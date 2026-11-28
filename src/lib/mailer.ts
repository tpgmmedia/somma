import { mailConfig, type MailConfig } from "@/lib/settings";
import { SITE } from "@/lib/content";

/**
 * Outgoing email through InboxMail (https://developers.useinbox.email).
 * POST /api/v1/emails/send with a Bearer key; `from` must be a mailbox that
 * exists in the InboxMail workspace. Keys are entered in /admin/settings.
 */
const API =
  process.env.NODE_ENV !== "production" && process.env.INBOXMAIL_API_URL // local tests point this at a fake server
    ? process.env.INBOXMAIL_API_URL
    : "https://api.useinbox.email/api/v1";

export type SendResult =
  | { ok: true; id: string }
  | { ok: false; error: string; status: number; retryAfter?: number; fatal: boolean };

export type Outgoing = { to: string; subject: string; text: string; html: string; fromName?: string; idempotencyKey?: string };

export function mailReady(cfg: MailConfig): cfg is MailConfig & { apiKey: string; from: string } {
  return Boolean(cfg.apiKey && cfg.from);
}

function errorText(body: unknown, status: number): string {
  const b = body as { error?: unknown; message?: unknown } | null;
  const e = b?.error as { message?: unknown; code?: unknown } | string | undefined;
  if (typeof e === "string") return typeof b?.message === "string" ? `${e}: ${b.message}` : e;
  if (e && typeof e.message === "string") return typeof e.code === "string" ? `${e.message} (${e.code})` : e.message;
  if (typeof b?.message === "string") return b.message;
  return `InboxMail answered ${status}`;
}

async function request(apiKey: string, path: string, init: RequestInit = {}) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json", ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers },
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
  });
  const body = await res.json().catch(() => null);
  return { res, body };
}

/** Describes the key: live or Sandbox, workspace and plan. */
export async function whoAmI(apiKey: string) {
  const { res, body } = await request(apiKey, "/whoami");
  if (!res.ok) throw new Error(errorText(body, res.status));
  const d = (body as { data?: { livemode?: boolean; workspace?: { name?: string } | null; plan?: { name?: string } | null } })?.data ?? {};
  return { live: Boolean(d.livemode), workspace: d.workspace?.name ?? "", plan: d.plan?.name ?? "" };
}

/** Sends one email to one person. Never throws. */
export async function sendEmail(msg: Outgoing, cfg?: MailConfig): Promise<SendResult> {
  const c = cfg ?? (await mailConfig());
  if (!mailReady(c)) return { ok: false, error: "Email is not set up yet (Admin → Settings → Email).", status: 0, fatal: true };
  const subject = msg.subject.replace(/[\r\n]+/g, " ").trim().slice(0, 250);
  try {
    const { res, body } = await request(c.apiKey, "/emails/send", {
      method: "POST",
      headers: msg.idempotencyKey ? { "Idempotency-Key": msg.idempotencyKey.slice(0, 200) } : {},
      body: JSON.stringify({
        from: c.from,
        from_name: (msg.fromName || c.fromName).replace(/[\r\n"<>]+/g, " ").trim().slice(0, 100),
        to: [msg.to],
        subject,
        text_body: msg.text,
        html_body: msg.html,
      }),
    });
    if (res.ok) {
      const id = String((body as { data?: { id?: unknown } })?.data?.id ?? "");
      return { ok: true, id };
    }
    const retry = Number(res.headers.get("retry-after"));
    return {
      ok: false,
      status: res.status,
      error: errorText(body, res.status),
      retryAfter: Number.isFinite(retry) && retry > 0 ? retry : undefined,
      // Key, plan, quota or sender problems affect every message, so a broadcast should stop.
      fatal: [401, 403, 404, 409].includes(res.status),
    };
  } catch (err) {
    return { ok: false, status: 0, error: err instanceof Error ? err.message : "Network error", fatal: false };
  }
}

/* ---------- Layout ---------- */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** Plain text to safe HTML paragraphs, with web addresses turned into links. */
export function textToHtml(text: string) {
  return text
    .trim()
    .split(/\n{2,}/)
    .map((para) => {
      const html = esc(para)
        .replace(/\n/g, "<br>")
        .replace(/\bhttps?:\/\/[^\s<]+[^\s<.,;:!?)\]'"]/g, (url) => `<a href="${url}" style="color:#b4232a;text-decoration:underline">${url}</a>`);
      return `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#1a2213">${html}</p>`;
    })
    .join("\n");
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://www.specialopsacademy.org").replace(/\/$/, "");
}

/** Wraps a message in the SOMMA email frame (inline styles for email clients). */
export function emailHtml({ subject, text, footer }: { subject: string; text: string; footer?: string }) {
  const site = siteUrl();
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#efedc4">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#efedc4;padding:24px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fffdf3;border-radius:14px;overflow:hidden;border:1px solid #ded9a8">
<tr><td style="background:#131810;padding:20px 28px">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="vertical-align:middle"><img src="${site}/brand/somma-mark.png" width="36" height="36" alt="" style="display:block;border:0"></td>
<td style="vertical-align:middle;padding-left:12px;font-family:Arial,Helvetica,sans-serif;font-size:18px;font-weight:700;letter-spacing:2px;color:#f3f0d2">SOMMA</td>
</tr></table>
</td></tr>
<tr><td style="height:4px;background:#d42b2f;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:32px 28px 16px;font-family:Arial,Helvetica,sans-serif">
${textToHtml(text)}
</td></tr>
<tr><td style="padding:16px 28px 28px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#6b6f5a;border-top:1px solid #ece7bd">
${footer ? `${esc(footer)}<br>` : ""}Questions? Reply to this email or write to <a href="mailto:${SITE.admissionsEmail}" style="color:#6b6f5a">${SITE.admissionsEmail}</a>.<br>
Special Ops Ministry and Missions Academy · <a href="${site}" style="color:#6b6f5a">${esc(site.replace(/^https?:\/\//, ""))}</a>
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}
