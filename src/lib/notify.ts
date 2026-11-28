import { db } from "@/lib/db";
import { fill, firstName, getTemplate } from "@/lib/email-templates";
import { formatEventDate } from "@/lib/events";
import { emailHtml, mailReady, sendEmail } from "@/lib/mailer";
import { formatMoney } from "@/lib/money";
import { mailConfig } from "@/lib/settings";

/**
 * Confirmation emails. Programmes: on registration when free, on confirmed
 * payment when paid. Events: the same. Each person gets one confirmation per
 * registration; repeats are skipped. Failures are logged, never thrown, so a
 * registration or payment is never held up by email.
 */
export async function sendRegistrationConfirmation(kind: "programme" | "event", id: string) {
  try {
    const cfg = await mailConfig();
    if (!mailReady(cfg)) return;

    const already = await db.emailLog.findFirst({
      where: { kind: "CONFIRMATION", status: "SENT", ...(kind === "event" ? { eventRegistrationId: id } : { registrationId: id }) },
      select: { id: true },
    });
    if (already) return;

    let to: string, subject: string, text: string, fromName: string;
    if (kind === "programme") {
      const r = await db.registration.findUnique({ where: { id }, include: { programme: true } });
      if (!r || r.status === "DECLINED") return;
      const t = await getTemplate(`programme:${r.programme.slug}`);
      if (!t.enabled) return;
      const values = {
        name: r.fullName,
        firstName: firstName(r.fullName),
        programme: r.programme.name,
        amount: r.amountKobo > 0 ? formatMoney(r.amountKobo, r.currency) : "Free",
        reference: r.paymentReference ?? "",
      };
      ({ to, fromName } = { to: r.email, fromName: t.fromName });
      subject = fill(t.subject, values);
      text = fill(t.body, values);
    } else {
      const r = await db.eventRegistration.findUnique({ where: { id }, include: { event: true } });
      if (!r || r.status === "CANCELLED") return;
      const t = await getTemplate("event:default");
      if (!t.enabled) return;
      const e = r.event;
      const when = formatEventDate(e.startsAt, e.endsAt, e.timezone);
      const values = {
        name: r.fullName,
        firstName: firstName(r.fullName),
        event: e.title,
        date: [when.dateText, when.timeText].filter(Boolean).join(", "),
        location: e.location,
        joinDetails: e.joinDetails ?? "",
        amount: r.amountKobo > 0 ? formatMoney(r.amountKobo, r.currency) : "Free",
        reference: r.paymentReference ?? "",
      };
      ({ to, fromName } = { to: r.email, fromName: t.fromName });
      subject = fill(t.subject, values);
      text = fill(t.body, values);
    }

    const result = await sendEmail(
      { to, subject, text, html: emailHtml({ subject, text }), fromName, idempotencyKey: `confirm_${kind}_${id}` },
      cfg,
    );
    await db.emailLog.create({
      data: {
        kind: "CONFIRMATION",
        to,
        subject,
        status: result.ok ? "SENT" : "FAILED",
        providerId: result.ok ? result.id : null,
        error: result.ok ? null : result.error.slice(0, 500),
        ...(kind === "event" ? { eventRegistrationId: id } : { registrationId: id }),
      },
    });
    if (!result.ok) console.error("[notify] confirmation failed", kind, id, result.status, result.error);
  } catch (err) {
    console.error("[notify] confirmation crashed", kind, id, err);
  }
}
