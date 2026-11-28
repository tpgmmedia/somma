import Link from "next/link";
import { updateMessageStatus } from "@/app/admin/actions";
import { PageTitle, fmtDate } from "@/components/admin/ui";
import { adminOrNull } from "@/lib/admin";
import { MESSAGE_STATUSES, type MessageStatus } from "@/lib/content";
import { db } from "@/lib/db";
import { AnswerList } from "@/components/admin/answer-list";
import { ContactFieldsForm } from "@/components/admin/contact-fields-form";
import { contactFormFields } from "@/lib/settings";

export const metadata = { title: "Messages" };

const LABEL: Record<MessageStatus, string> = { NEW: "Unread", READ: "Read", ARCHIVED: "Archived" };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function MessagesPage({ searchParams }: Props) {
  if (!(await adminOrNull())) return null;
  const sp = await searchParams;
  const view = (MESSAGE_STATUSES as readonly string[]).includes(String(sp.view)) ? (sp.view as MessageStatus) : undefined;

  const [messages, counts, contactFields] = await Promise.all([
    db.contactMessage.findMany({
      where: view ? { status: view } : { status: { not: "ARCHIVED" } },
      orderBy: { createdAt: "desc" },
      take: 300,
    }),
    db.contactMessage.groupBy({ by: ["status"], _count: { _all: true } }),
    contactFormFields(),
  ]);
  const count = (s: MessageStatus) => counts.find((c) => c.status === s)?._count._all ?? 0;

  const tabs = [
    { href: "/admin/messages", label: "Inbox", n: count("NEW") + count("READ"), active: !view },
    { href: "/admin/messages?view=NEW", label: "Unread", n: count("NEW"), active: view === "NEW" },
    { href: "/admin/messages?view=ARCHIVED", label: "Archived", n: count("ARCHIVED"), active: view === "ARCHIVED" },
  ];

  return (
    <>
      <PageTitle title="Messages" sub="Sent from the contact page. Reply by email, then mark them read or archive them." />

      <details className="mb-6 rounded-2xl border border-line bg-surface p-5">
        <summary className="cursor-pointer text-sm font-semibold">
          Contact form questions{contactFields.length ? ` (${contactFields.length} extra)` : ""}
        </summary>
        <div className="mt-5">
          <ContactFieldsForm initial={contactFields} />
        </div>
      </details>

      <div className="mb-6 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={t.active ? "page" : undefined}
            className={`rounded-full border px-4 py-2 text-sm font-medium ${t.active ? "border-fg bg-raise text-fg" : "border-line-2 text-muted hover:text-fg"}`}
          >
            {t.label} <span className="ml-1 font-mono text-xs text-dim">{t.n}</span>
          </Link>
        ))}
      </div>

      {messages.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-2 p-10 text-center text-muted">
          {view === "ARCHIVED" ? "Nothing archived." : "No messages yet. They appear here when someone uses the contact page."}
        </div>
      ) : (
        <ul className="grid gap-3">
          {messages.map((m) => (
            <li key={m.id} className={`rounded-2xl border p-5 ${m.status === "NEW" ? "border-accent/50 bg-accent/5" : "border-line bg-surface"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {m.status === "NEW" && <span className="size-2 rounded-full bg-accent" aria-label="Unread" />}
                    <span className="font-medium">{m.name}</span>
                    <span className="text-sm text-muted">{m.email}</span>
                    {m.phone && <span className="text-sm text-muted">· {m.phone}</span>}
                  </div>
                  <div className="mt-1 font-mono text-[11px] uppercase tracking-[0.08em] text-gold">{m.subject}</div>
                </div>
                <span className="font-mono text-xs text-dim">{fmtDate(m.createdAt)}</span>
              </div>
              <p className="mt-3 whitespace-pre-line text-[15px] text-fg/90">{m.message}</p>
              <AnswerList answers={m.answers} open />
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                <a
                  href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}
                  className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:bg-accent-2"
                >
                  Reply by email
                </a>
                {(m.status === "NEW" ? (["READ", "ARCHIVED"] as const) : m.status === "READ" ? (["NEW", "ARCHIVED"] as const) : (["READ"] as const)).map((next) => (
                  <form key={next} action={updateMessageStatus}>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="status" value={next} />
                    <button type="submit" className="rounded-full border border-line-2 px-4 py-2 text-sm font-medium hover:border-fg">
                      {next === "READ" ? (m.status === "ARCHIVED" ? "Move to inbox" : "Mark read") : next === "NEW" ? "Mark unread" : "Archive"}
                    </button>
                  </form>
                ))}
                <span className="ml-auto font-mono text-[11px] text-dim">{LABEL[m.status as MessageStatus] ?? m.status}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
