import { clearMailSettings, clearPaymentSettings } from "@/app/admin/settings-actions";
import { CopyLink } from "@/components/admin/copy-link";
import { MailSettingsForm, TestMailButton } from "@/components/admin/mail-settings-form";
import { PaymentSettingsForm, TestConnectionButton } from "@/components/admin/payment-settings-form";
import { PageTitle, fmtDate } from "@/components/admin/ui";
import { adminOrNull } from "@/lib/admin";
import { db } from "@/lib/db";
import { siteOrigin } from "@/lib/flutterwave";
import { secretsReady } from "@/lib/secret-box";
import { FLW, flutterwaveConfig, mailConfig, readSetting, MAIL } from "@/lib/settings";

export const metadata = { title: "Settings" };

const hint = (v: string | null) => (v ? `…${v.slice(-4)}` : null);

export default async function SettingsPage() {
  await adminOrNull();
  const [cfg, origin, mail, savedFromName, rows] = await Promise.all([
    flutterwaveConfig(),
    siteOrigin(),
    mailConfig(),
    readSetting(MAIL.fromName),
    db.setting.findMany({ where: { key: { in: Object.values(FLW) } }, select: { updatedAt: true, updatedBy: true }, orderBy: { updatedAt: "desc" }, take: 1 }),
  ]);
  const ready = secretsReady();
  const connected = Boolean(cfg.secretKey);
  const test = cfg.secretKey?.includes("_TEST");
  const webhookUrl = "/api/flutterwave/webhook";
  const last = rows[0];
  const mailOn = Boolean(mail.apiKey && mail.from);

  return (
    <>
      <PageTitle title="Settings" sub="Payment and email keys for the academy site." />

      <section className="grid gap-6 rounded-2xl border border-line bg-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl leading-none font-extrabold uppercase">Payments · Flutterwave</h2>
            <p className="mt-2 max-w-2xl text-sm text-muted">
              Registration fees for programmes and events are collected through Flutterwave. Keys entered here take effect immediately; no redeploy needed.
            </p>
          </div>
          <span
            className={`rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-[0.08em] ${
              connected ? (test ? "border-warn/40 bg-warn/10 text-warn" : "border-ok/40 bg-ok/10 text-ok") : "border-line-2 text-muted"
            }`}
          >
            {connected ? (test ? "Connected · test mode" : "Connected · live") : "Not connected"}
          </span>
        </div>

        {!ready && (
          <div className="rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
            The server is missing its encryption key (APP_SECRET), so payment keys cannot be saved here yet.
          </div>
        )}
        {cfg.source === "server" && (
          <div className="rounded-xl border border-line-2 px-4 py-3 text-sm text-muted">
            Keys currently come from the server settings. Saving keys here will take over from them.
          </div>
        )}

        <PaymentSettingsForm
          disabled={!ready}
          saved={{ publicKey: cfg.source === "admin" ? cfg.publicKey : null, secretKeyHint: cfg.source === "admin" ? hint(cfg.secretKey) : null, secretHashHint: hint(cfg.secretHash) }}
        />

        <div className="grid gap-3 border-t border-line pt-6">
          <h3 className="font-display text-xl font-extrabold uppercase">Webhook</h3>
          <p className="max-w-2xl text-sm text-muted">
            In Flutterwave, open <strong className="text-fg">Settings → Webhooks</strong>, paste this URL, paste the same secret hash as above, and turn on the charge events. It confirms payments even if someone closes the tab before returning to the site.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <code className="rounded-lg border border-line-2 bg-bg px-3 py-2 font-mono text-sm text-fg">{origin}{webhookUrl}</code>
            <CopyLink path={webhookUrl} label="Copy URL" />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          <TestConnectionButton disabled={!connected} />
          {last && <span className="font-mono text-[11px] text-dim">Last changed {fmtDate(last.updatedAt)}{last.updatedBy ? ` by ${last.updatedBy}` : ""}</span>}
        </div>

        {cfg.source === "admin" && (
          <details className="rounded-xl border border-bad/30 p-4">
            <summary className="cursor-pointer text-sm font-semibold text-bad">Remove saved keys</summary>
            <form action={clearPaymentSettings} className="mt-3 flex flex-wrap items-center gap-3">
              <p className="text-sm text-muted">Online payment stops until new keys are saved. Registrations will be saved as unpaid.</p>
              <input name="currentPassword" type="password" required placeholder="Your password" autoComplete="current-password" className="rounded-lg border border-line-2 bg-bg px-3 py-2 text-sm text-fg focus:border-accent focus:outline-none" />
              <button type="submit" className="rounded-full bg-bad px-4 py-2 text-sm font-semibold text-bg">Remove keys</button>
            </form>
          </details>
        )}
      </section>

      <section id="email" className="mt-8 grid scroll-mt-24 gap-6 rounded-2xl border border-line bg-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl leading-none font-extrabold uppercase">Email · InboxMail</h2>
            <p className="mt-2 max-w-2xl text-sm text-muted">
              Sends the welcome email when someone registers (or when they pay, for paid programmes and events), and the bulk emails from Admin → Emails.
            </p>
          </div>
          <span className={`rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-[0.08em] ${mailOn ? "border-ok/40 bg-ok/10 text-ok" : "border-line-2 text-muted"}`}>
            {mailOn ? "Connected" : "Not connected"}
          </span>
        </div>
        <MailSettingsForm disabled={!ready} saved={{ from: mail.from, fromName: savedFromName, apiKeyHint: hint(mail.apiKey) }} />
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          <TestMailButton disabled={!mailOn} />
        </div>
        {mail.apiKey && (
          <details className="rounded-xl border border-bad/30 p-4">
            <summary className="cursor-pointer text-sm font-semibold text-bad">Remove email settings</summary>
            <form action={clearMailSettings} className="mt-3 flex flex-wrap items-center gap-3">
              <p className="text-sm text-muted">Registration emails and bulk emails stop until new settings are saved.</p>
              <input name="currentPassword" type="password" required placeholder="Your password" autoComplete="current-password" className="rounded-lg border border-line-2 bg-bg px-3 py-2 text-sm text-fg focus:border-accent focus:outline-none" />
              <button type="submit" className="rounded-full bg-bad px-4 py-2 text-sm font-semibold text-bg">Remove</button>
            </form>
          </details>
        )}
      </section>
    </>
  );
}
