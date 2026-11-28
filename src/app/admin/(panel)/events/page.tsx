import Link from "next/link";
import { CopyLink } from "@/components/admin/copy-link";
import { PageTitle } from "@/components/admin/ui";
import { adminOrNull } from "@/lib/admin";
import { db } from "@/lib/db";
import { formatEventDate, isPast } from "@/lib/events";
import { formatMoney } from "@/lib/money";

export const metadata = { title: "Events" };

export default async function AdminEventsPage() {
  if (!(await adminOrNull())) return null;
  const events = await db.event.findMany({
    orderBy: { startsAt: "desc" },
    include: { registrations: { select: { paymentStatus: true, status: true, amountKobo: true } } },
  });

  return (
    <>
      <PageTitle title="Events" sub="Create an event, publish it, and share its link. Each event gets its own page with registration and payment.">
        <Link href="/admin/events/new" className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-2">
          <span className="ico" aria-hidden="true">add</span>
          New event
        </Link>
      </PageTitle>

      {events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-2 p-10 text-center text-muted">
          No events yet. Create one, publish it, then copy its link to share on WhatsApp or social media.
        </div>
      ) : (
        <ul className="grid gap-3">
          {events.map((e) => {
            const confirmed = e.registrations.filter((r) => r.status === "CONFIRMED" && r.paymentStatus !== "UNPAID");
            const paid = e.registrations.filter((r) => r.paymentStatus === "PAID");
            const collected = paid.reduce((n, r) => n + r.amountKobo, 0);
            const { dateText, timeText } = formatEventDate(e.startsAt, e.endsAt, e.timezone);
            const past = isPast(e);
            return (
              <li key={e.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-surface p-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/admin/events/${e.id}`} className="font-display text-2xl leading-none font-extrabold uppercase hover:text-gold">
                      {e.title}
                    </Link>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] ${
                        e.published ? "border-ok/40 bg-ok/10 text-ok" : "border-line-2 text-muted"
                      }`}
                    >
                      {e.published ? "Published" : "Draft"}
                    </span>
                    {past && <span className="rounded-full border border-line-2 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-dim">Ended</span>}
                  </div>
                  <div className="mt-1.5 text-sm text-muted">
                    {dateText} · {timeText} · {e.location}
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-dim">
                    {confirmed.length}
                    {e.capacity ? ` / ${e.capacity}` : ""} registered
                    {e.feeKobo > 0 ? ` · ${paid.length} paid · ${formatMoney(collected, e.currency)} collected` : " · free"}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {e.published && <CopyLink path={`/events/${e.slug}`} />}
                  <a
                    href={e.published ? `/events/${e.slug}` : `/events/${e.slug}?preview=${e.id}`}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex items-center gap-2 rounded-full border border-line-2 px-4 py-2 text-sm font-medium hover:border-fg"
                  >
                    <span className="ico" style={{ fontSize: 18 }} aria-hidden="true">visibility</span>
                    {e.published ? "View" : "Preview"}
                  </a>
                  <Link href={`/admin/events/${e.id}`} className="inline-flex items-center gap-2 rounded-full border border-line-2 px-4 py-2 text-sm font-medium hover:border-fg">
                    <span className="ico" style={{ fontSize: 18 }} aria-hidden="true">edit</span>
                    Manage
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
