import Link from "next/link";
import { PageTitle, StatusBadge, fmtDate } from "@/components/admin/ui";
import { adminOrNull } from "@/lib/admin";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";

export const metadata = { title: "Dashboard" };

export default async function AdminDashboard() {
  if (!(await adminOrNull())) return null;

  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [total, pending, lastWeek, programmes, recent, paidByCurrency, unpaid, unread, upcomingEvents] = await Promise.all([
    db.registration.count(),
    db.registration.count({ where: { status: "PENDING" } }),
    db.registration.count({ where: { createdAt: { gte: weekAgo } } }),
    db.programme.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { registrations: true } } } }),
    db.registration.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { programme: { select: { name: true } } } }),
    db.registration.groupBy({ by: ["currency"], where: { paymentStatus: "PAID" }, _sum: { amountKobo: true } }),
    db.registration.count({ where: { paymentStatus: "UNPAID" } }),
    db.contactMessage.count({ where: { status: "NEW" } }),
    db.event.count({ where: { startsAt: { gte: new Date() } } }),
  ]);
  const collected = paidByCurrency.length
    ? paidByCurrency.map((g) => formatMoney(g._sum.amountKobo ?? 0, g.currency)).join(" + ")
    : formatMoney(0, "NGN");

  const stats = [
    { label: "Registrations", value: total, href: "/admin/registrations" },
    { label: "Awaiting review", value: pending, href: "/admin/registrations?status=PENDING", accent: pending > 0 },
    { label: "Fees collected", value: collected, href: "/admin/registrations?payment=PAID" },
    { label: "Awaiting payment", value: unpaid, href: "/admin/registrations?payment=UNPAID" },
    { label: "Last 7 days", value: lastWeek, href: "/admin/registrations" },
    { label: "Unread messages", value: unread, href: "/admin/messages", accent: unread > 0 },
    { label: "Upcoming events", value: upcomingEvents, href: "/admin/events" },
  ];

  return (
    <>
      <PageTitle title="Dashboard" sub="Registrations, payments and messages at a glance." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className={`group rounded-2xl border p-6 transition-colors ${s.accent ? "border-accent/50 bg-accent/10" : "border-line bg-surface hover:border-line-2"}`}
          >
            <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-dim">{s.label}</div>
            <div className={`mt-3 font-display text-5xl leading-none font-black tabular-nums md:text-6xl ${s.accent ? "text-accent" : ""}`}>{s.value}</div>
          </Link>
        ))}
      </div>

      <h2 className="mt-12 mb-4 font-display text-3xl font-extrabold uppercase">Programmes</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        {programmes.map((p) => (
          <div key={p.id} className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="font-display text-3xl leading-none font-extrabold uppercase">{p.name}</div>
                <div className="mt-2 text-sm text-muted">
                  {p.duration} · {p.schedule} · {p.format}
                </div>
              </div>
              <span
                className={`shrink-0 rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-[0.06em] ${
                  p.registrationOpen ? "border-ok/40 bg-ok/10 text-ok" : "border-line-2 text-muted"
                }`}
              >
                {p.registrationOpen ? "Open" : "Closed"}
              </span>
            </div>
            <div className="flex items-end justify-between gap-4 border-t border-line pt-4">
              <div>
                <div className="font-display text-4xl leading-none font-black tabular-nums">{p._count.registrations}</div>
                <div className="mt-1 text-sm text-muted">registrations</div>
              </div>
              <div className="flex gap-2">
                <Link href={`/admin/registrations?programme=${p.slug}`} className="rounded-full border border-line-2 px-4 py-2 text-sm font-medium hover:border-fg">
                  View
                </Link>
                <Link href="/admin/programmes" className="rounded-full border border-line-2 px-4 py-2 text-sm font-medium hover:border-fg">
                  Edit
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>

      <h2 className="mt-12 mb-4 font-display text-3xl font-extrabold uppercase">Latest registrations</h2>
      {recent.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-2 p-10 text-center text-muted">
          No registrations yet. They appear here as soon as someone submits the form at <span className="font-mono text-fg">/register</span>.
        </div>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {recent.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <div className="truncate font-medium">{r.fullName}</div>
                <div className="truncate text-sm text-muted">
                  {r.email} · {r.programme.name}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-mono text-xs text-dim">{fmtDate(r.createdAt)}</span>
                <StatusBadge status={r.status} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
