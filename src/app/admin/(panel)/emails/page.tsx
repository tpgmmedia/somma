import { randomUUID } from "node:crypto";
import { resumeBroadcast } from "@/app/admin/emails/actions";
import { BroadcastForm } from "@/components/admin/broadcast-form";
import { PageTitle, fmtDate } from "@/components/admin/ui";
import { adminOrNull } from "@/lib/admin";
import { audienceOptions } from "@/lib/audience";
import { db } from "@/lib/db";
import { mailReady } from "@/lib/mailer";
import { mailConfig } from "@/lib/settings";
import { EmailTabs, MailOff } from "./tabs";

export const metadata = { title: "Emails" };
// Bulk sends run inside the server action on this page.
export const maxDuration = 300;

const KIND: Record<string, string> = { CONFIRMATION: "Registration", BROADCAST: "Bulk", TEST: "Test" };
const STATUS_TONE: Record<string, string> = {
  DONE: "border-ok/40 bg-ok/10 text-ok",
  SENDING: "border-warn/40 bg-warn/10 text-warn",
  STOPPED: "border-bad/40 bg-bad/10 text-bad",
};

export default async function EmailsPage() {
  if (!(await adminOrNull())) return null;
  const [cfg, options, broadcasts, log] = await Promise.all([
    mailConfig(),
    audienceOptions(),
    db.broadcast.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
    db.emailLog.findMany({ orderBy: { createdAt: "desc" }, take: 60 }),
  ]);
  const on = mailReady(cfg);

  return (
    <>
      <PageTitle title="Emails" sub="Email everyone in a programme or event, and see every email the site has sent." />
      <EmailTabs active="bulk" />
      {!on && <MailOff />}

      <section className="grid gap-5 rounded-2xl border border-line bg-surface p-6">
        <div>
          <h2 className="font-display text-3xl leading-none font-extrabold uppercase">New bulk email</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Choose a group, write the message, send yourself a test, then review and send. Sent from {cfg.from ?? "your InboxMail address"}.
          </p>
        </div>
        <BroadcastForm options={options} token={randomUUID()} disabled={!on} />
      </section>

      <section className="mt-10">
        <h2 className="mb-4 font-display text-3xl leading-none font-extrabold uppercase">Sent bulk emails</h2>
        {broadcasts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line-2 p-8 text-center text-muted">None yet.</div>
        ) : (
          <ul className="grid gap-3">
            {broadcasts.map((b) => (
              <li key={b.id} className="rounded-2xl border border-line bg-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-medium">{b.subject}</div>
                    <div className="mt-1 text-sm text-muted">{b.audienceLabel}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className={`rounded-full border px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.06em] ${STATUS_TONE[b.status] ?? "border-line-2 text-muted"}`}>
                      {b.status === "DONE" ? "Sent" : b.status === "SENDING" ? "Sending" : "Stopped"}
                    </span>
                    <span className="font-mono text-xs text-dim">{fmtDate(b.createdAt)}</span>
                  </div>
                </div>
                <p className="mt-3 font-mono text-xs text-muted">
                  {b.sent} of {b.total} delivered to InboxMail{b.failed ? ` · ${b.failed} failed` : ""} · by {b.createdBy}
                </p>
                {b.note && <p className="mt-2 text-sm text-bad">{b.note}</p>}
                {b.status !== "DONE" && on && (b.status === "STOPPED" || b.createdAt < new Date(Date.now() - 10 * 60_000)) && (
                  <form action={resumeBroadcast} className="mt-3">
                    <input type="hidden" name="id" value={b.id} />
                    <button type="submit" className="rounded-full border border-line-2 px-4 py-2 text-sm font-semibold hover:border-fg">
                      Send to the rest
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="mb-4 font-display text-3xl leading-none font-extrabold uppercase">Sending log</h2>
        {log.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line-2 p-8 text-center text-muted">No emails sent yet.</div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-line">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-surface font-mono text-[11px] uppercase tracking-[0.08em] text-dim">
                <tr>
                  <th className="px-4 py-3 font-normal">When</th>
                  <th className="px-4 py-3 font-normal">Type</th>
                  <th className="px-4 py-3 font-normal">To</th>
                  <th className="px-4 py-3 font-normal">Subject</th>
                  <th className="px-4 py-3 font-normal">Result</th>
                </tr>
              </thead>
              <tbody>
                {log.map((l) => (
                  <tr key={l.id} className="border-t border-line align-top">
                    <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-dim">{fmtDate(l.createdAt)}</td>
                    <td className="px-4 py-3 text-muted">{KIND[l.kind] ?? l.kind}</td>
                    <td className="px-4 py-3">{l.to}</td>
                    <td className="px-4 py-3 text-muted">{l.subject}</td>
                    <td className="px-4 py-3">
                      {l.status === "SENT" ? <span className="text-ok">Sent</span> : <span className="text-bad" title={l.error ?? ""}>Failed{l.error ? `: ${l.error}` : ""}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
