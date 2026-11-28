import { resetTemplate } from "@/app/admin/emails/actions";
import { TemplateForm } from "@/components/admin/template-form";
import { PageTitle, fmtDate } from "@/components/admin/ui";
import { adminOrNull } from "@/lib/admin";
import { JOIN_LINKS } from "@/lib/content";
import { db } from "@/lib/db";
import { PLACEHOLDERS, getTemplate } from "@/lib/email-templates";
import { mailReady } from "@/lib/mailer";
import { mailConfig } from "@/lib/settings";
import { EmailTabs, MailOff } from "../tabs";

export const metadata = { title: "Registration emails" };

export default async function TemplatesPage() {
  if (!(await adminOrNull())) return null;
  const [cfg, programmes, rows] = await Promise.all([
    mailConfig(),
    db.programme.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true, name: true, feeKobo: true } }),
    db.emailTemplate.findMany({ select: { key: true, updatedAt: true, updatedBy: true } }),
  ]);
  // Programmes joined through a community link (YMTS on Telegram) have no registration email.
  const list = [
    ...programmes
      .filter((p) => !JOIN_LINKS[p.slug])
      .map((p) => ({ key: `programme:${p.slug}`, title: p.name, when: p.feeKobo > 0 ? "Sent when the registration fee is paid." : "Sent as soon as someone registers.", kind: "programme" as const })),
    { key: "event:default", title: "Every event", when: "Sent when someone registers for an event (after payment, for paid events). Includes the joining details you set on the event.", kind: "event" as const },
  ];
  const templates = await Promise.all(list.map(async (l) => ({ ...l, t: await getTemplate(l.key), saved: rows.find((r) => r.key === l.key) })));

  return (
    <>
      <PageTitle title="Emails" sub="The welcome email each person receives when they register." />
      <EmailTabs active="templates" />
      {!mailReady(cfg) && <MailOff />}

      <div className="grid gap-6">
        {templates.map(({ key, title, when, kind, t, saved }) => (
          <section key={key} className="grid gap-5 rounded-2xl border border-line bg-surface p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-3xl leading-none font-extrabold uppercase">{title}</h2>
                <p className="mt-2 text-sm text-muted">{when}</p>
              </div>
              <span className="font-mono text-[11px] text-dim">
                {saved ? `Edited ${fmtDate(saved.updatedAt)}${saved.updatedBy ? ` by ${saved.updatedBy}` : ""}` : "Default text"}
              </span>
            </div>
            <TemplateForm t={t} placeholders={PLACEHOLDERS[kind]} disabled={false} />
            {saved && (
              <form action={resetTemplate} className="border-t border-line pt-4">
                <input type="hidden" name="key" value={key} />
                <button type="submit" className="text-sm text-muted underline hover:text-fg">Go back to the default text</button>
              </form>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
