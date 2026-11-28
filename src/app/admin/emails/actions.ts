"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { audienceRecipients, type Recipient } from "@/lib/audience";
import { db } from "@/lib/db";
import { defaultTemplate, fill, firstName } from "@/lib/email-templates";
import { emailHtml, mailReady, sendEmail, type SendResult } from "@/lib/mailer";
import { mailConfig } from "@/lib/settings";

export type EmailActionState = { ok: boolean; message: string } | null;

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function validateMessage(subject: string, body: string): string | null {
  if (subject.trim().length < 3) return "Write a subject.";
  if (subject.length > 200) return "Keep the subject under 200 characters.";
  if (body.trim().length < 10) return "Write the message.";
  if (body.length > 20000) return "Keep the message under 20,000 characters.";
  return null;
}

/* ---------- Bulk email ---------- */

const BUDGET_MS = 270_000; // stop cleanly before the function's 300 s limit

/** Sends a broadcast to everyone in `recipients` who has not already received it. */
async function deliver(broadcastId: string, recipients: Recipient[]) {
  const cfg = await mailConfig();
  const b = await db.broadcast.findUniqueOrThrow({ where: { id: broadcastId } });
  const done = new Set(
    (await db.emailLog.findMany({ where: { broadcastId, status: "SENT" }, select: { to: true } })).map((l) => l.to.toLowerCase()),
  );
  const queue = recipients.filter((r) => !done.has(r.email.toLowerCase()));
  const started = Date.now();
  let sent = 0, failed = 0, i = 0, consecutiveLimits = 0;
  let stop: string | null = null;

  const one = async (r: Recipient) => {
    const values = { name: r.name, firstName: firstName(r.name), programme: r.context, event: r.context };
    const subject = fill(b.subject, values);
    const text = fill(b.body, values);
    const msg = {
      to: r.email,
      subject,
      text,
      html: emailHtml({ subject, text, footer: `You are receiving this because you registered for ${r.context}.` }),
      idempotencyKey: `bc_${broadcastId}_${r.email.toLowerCase()}`,
    };
    let res: SendResult = await sendEmail(msg, cfg);
    if (!res.ok && res.status === 429) {
      await sleep(Math.min((res.retryAfter ?? 5) * 1000, 20_000));
      res = await sendEmail(msg, cfg);
    }
    await db.emailLog.create({
      data: {
        kind: "BROADCAST",
        broadcastId,
        to: r.email,
        subject,
        status: res.ok ? "SENT" : "FAILED",
        providerId: res.ok ? res.id : null,
        error: res.ok ? null : res.error.slice(0, 500),
        registrationId: r.registrationId ?? null,
        eventRegistrationId: r.eventRegistrationId ?? null,
      },
    });
    if (res.ok) {
      sent++;
      consecutiveLimits = 0;
    } else {
      failed++;
      if (res.fatal) stop = `InboxMail stopped the send: ${res.error}`;
      else if (res.status === 429 && ++consecutiveLimits >= 3) stop = "InboxMail's sending limit was reached. Try “Send to the rest” later.";
    }
  };

  const worker = async () => {
    while (!stop && i < queue.length) {
      if (Date.now() - started > BUDGET_MS) {
        stop = "Paused to stay within the time limit. Use “Send to the rest” to continue.";
        break;
      }
      await one(queue[i++]);
    }
  };
  await Promise.all([worker(), worker(), worker()]);

  const notSent = queue.length - sent - failed;
  // Per person: delivered once is delivered; "failed" means still not delivered.
  const logs = await db.emailLog.findMany({ where: { broadcastId }, select: { to: true, status: true } });
  const delivered = new Set(logs.filter((l) => l.status === "SENT").map((l) => l.to.toLowerCase()));
  const notDelivered = new Set(logs.filter((l) => l.status === "FAILED" && !delivered.has(l.to.toLowerCase())).map((l) => l.to.toLowerCase()));
  await db.broadcast.update({
    where: { id: broadcastId },
    data: {
      sent: delivered.size,
      failed: notDelivered.size,
      status: stop || notSent > 0 ? "STOPPED" : "DONE",
      note: stop ? `${stop}${notSent > 0 ? ` ${notSent} not attempted.` : ""}` : null,
      finishedAt: new Date(),
    },
  });
  return { sent, failed, notSent, stop };
}

export async function sendBroadcast(_prev: EmailActionState, fd: FormData): Promise<EmailActionState> {
  const me = await requireAdmin();
  const token = str(fd, "token");
  const audience = str(fd, "audience");
  const subject = str(fd, "subject").trim();
  const body = str(fd, "body").replace(/\r\n/g, "\n");
  if (!UUID.test(token)) return { ok: false, message: "Reload the page and try again." };
  if (str(fd, "confirm") !== "yes") return { ok: false, message: "Tick the box to confirm who it goes to." };
  const invalid = validateMessage(subject, body);
  if (invalid) return { ok: false, message: invalid };

  const cfg = await mailConfig();
  if (!mailReady(cfg)) return { ok: false, message: "Email is not set up yet. Add the InboxMail key in Settings → Email." };
  if (await db.broadcast.findUnique({ where: { id: token }, select: { id: true } })) {
    return { ok: false, message: "This email was already sent. Reload the page to write a new one." };
  }
  const busy = await db.broadcast.findFirst({ where: { status: "SENDING", createdAt: { gt: new Date(Date.now() - 10 * 60_000) } }, select: { id: true } });
  if (busy) return { ok: false, message: "Another bulk email is still sending. Wait for it to finish." };

  const target = await audienceRecipients(audience);
  if (!target) return { ok: false, message: "Choose who to send it to." };
  if (target.recipients.length === 0) return { ok: false, message: "Nobody is in that group yet." };

  await db.broadcast.create({
    data: { id: token, audience, audienceLabel: target.label, subject, body, total: target.recipients.length, createdBy: me.email },
  });
  const r = await deliver(token, target.recipients);
  revalidatePath("/admin/emails");
  const summary = `Sent to ${r.sent} of ${target.recipients.length}.${r.failed ? ` ${r.failed} failed.` : ""}`;
  return r.stop ? { ok: false, message: `${summary} ${r.stop}` } : { ok: true, message: summary };
}

export async function resumeBroadcast(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  if (!UUID.test(id)) return;
  const b = await db.broadcast.findUnique({ where: { id } });
  if (!b || b.status === "DONE") return;
  if (b.status === "SENDING" && b.createdAt > new Date(Date.now() - 10 * 60_000)) return;
  const target = await audienceRecipients(b.audience);
  if (!target) return;
  await db.broadcast.update({ where: { id }, data: { status: "SENDING", note: null } });
  await deliver(id, target.recipients);
  revalidatePath("/admin/emails");
}

/** Sends the draft to the signed-in admin only, with their name filled in. */
export async function sendBroadcastTest(_prev: EmailActionState, fd: FormData): Promise<EmailActionState> {
  const me = await requireAdmin();
  const subject = str(fd, "subject").trim();
  const body = str(fd, "body").replace(/\r\n/g, "\n");
  const invalid = validateMessage(subject, body);
  if (invalid) return { ok: false, message: invalid };
  const target = await audienceRecipients(str(fd, "audience"));
  const context = target?.recipients[0]?.context ?? "a SOMMA programme";
  const values = { name: me.name || me.email, firstName: firstName(me.name || "Friend"), programme: context, event: context };
  const s = `[Test] ${fill(subject, values)}`;
  const t = fill(body, values);
  const res = await sendEmail({ to: me.email, subject: s, text: t, html: emailHtml({ subject: s, text: t, footer: `You are receiving this because you registered for ${context}.` }) });
  await db.emailLog.create({ data: { kind: "TEST", to: me.email, subject: s, status: res.ok ? "SENT" : "FAILED", providerId: res.ok ? res.id : null, error: res.ok ? null : res.error.slice(0, 500) } });
  return res.ok ? { ok: true, message: `Test sent to ${me.email}.` } : { ok: false, message: `Not sent: ${res.error}` };
}

/* ---------- Templates ---------- */

async function validKey(key: string) {
  if (key === "programme:default" || key === "event:default") return true;
  const m = /^programme:([a-z0-9-]{1,80})$/.exec(key);
  return Boolean(m && (await db.programme.findUnique({ where: { slug: m[1] }, select: { id: true } })));
}

export async function saveTemplate(_prev: EmailActionState, fd: FormData): Promise<EmailActionState> {
  const me = await requireAdmin();
  const key = str(fd, "key");
  if (!(await validKey(key))) return { ok: false, message: "Unknown template." };
  const subject = str(fd, "subject").replace(/[\r\n]+/g, " ").trim();
  const body = str(fd, "body").replace(/\r\n/g, "\n");
  const fromName = str(fd, "fromName").replace(/[\r\n"<>]+/g, " ").trim().slice(0, 100);
  const enabled = fd.get("enabled") === "on";
  const invalid = validateMessage(subject, body);
  if (invalid) return { ok: false, message: invalid };
  await db.emailTemplate.upsert({
    where: { key },
    create: { key, subject, body, fromName, enabled, updatedBy: me.email },
    update: { subject, body, fromName, enabled, updatedBy: me.email },
  });
  revalidatePath("/admin/emails/templates");
  return { ok: true, message: enabled ? "Saved. New registrations get this email." : "Saved. This email is switched off." };
}

export async function resetTemplate(fd: FormData) {
  await requireAdmin();
  const key = str(fd, "key");
  if (!(await validKey(key))) return;
  await db.emailTemplate.deleteMany({ where: { key } });
  revalidatePath("/admin/emails/templates");
}

export async function sendTemplateTest(_prev: EmailActionState, fd: FormData): Promise<EmailActionState> {
  const me = await requireAdmin();
  const key = str(fd, "key");
  if (!(await validKey(key))) return { ok: false, message: "Unknown template." };
  const subject = str(fd, "subject").trim();
  const body = str(fd, "body").replace(/\r\n/g, "\n");
  const invalid = validateMessage(subject, body);
  if (invalid) return { ok: false, message: invalid };
  const sample: Record<string, string> = {
    name: me.name || "Sample Person",
    firstName: firstName(me.name || "Sample"),
    programme: key.startsWith("programme:") && key !== "programme:default" ? key.slice(10).replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "Sample Programme",
    event: "Sample Event",
    date: "Saturday 25 January 2027, 10:00 am (Lagos time)",
    location: "Online",
    joinDetails: "Join on Zoom: https://zoom.us/j/000000000",
    amount: "₦5,000",
    reference: "somma_p_sample",
  };
  const s = `[Test] ${fill(subject, sample)}`;
  const t = fill(body, sample);
  const res = await sendEmail({ to: me.email, subject: s, text: t, html: emailHtml({ subject: s, text: t }), fromName: str(fd, "fromName") || defaultTemplate(key).fromName });
  await db.emailLog.create({ data: { kind: "TEST", to: me.email, subject: s, status: res.ok ? "SENT" : "FAILED", providerId: res.ok ? res.id : null, error: res.ok ? null : res.error.slice(0, 500) } });
  return res.ok ? { ok: true, message: `Test sent to ${me.email}.` } : { ok: false, message: `Not sent: ${res.error}` };
}
