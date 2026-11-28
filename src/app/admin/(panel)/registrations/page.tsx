import Link from "next/link";
import { StatusSelect } from "@/components/admin/status-select";
import { PageTitle, PaymentBadge, StatusBadge, fmtDate } from "@/components/admin/ui";
import { adminOrNull } from "@/lib/admin";
import { PAYMENT_STATUSES, REGISTRATION_STATUSES } from "@/lib/content";
import { db } from "@/lib/db";
import { PAYMENT_LABEL, STATUS_LABEL, filtersToQuery, filtersToWhere, readFilters } from "@/lib/registrations";
import { AnswerList } from "@/components/admin/answer-list";

export const metadata = { title: "Registrations" };

const LIMIT = 500;
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function RegistrationsPage({ searchParams }: Props) {
  if (!(await adminOrNull())) return null;
  const filters = readFilters(await searchParams);

  const [rows, count, programmes] = await Promise.all([
    db.registration.findMany({
      where: filtersToWhere(filters),
      orderBy: { createdAt: "desc" },
      take: LIMIT,
      include: { programme: { select: { name: true } } },
    }),
    db.registration.count({ where: filtersToWhere(filters) }),
    db.programme.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
  ]);
  const filtered = Boolean(filters.programme || filters.status || filters.payment || filters.q);

  const control = "rounded-lg border border-line-2 bg-bg px-3 py-2.5 text-sm text-fg focus:border-accent focus:outline-none";

  return (
    <>
      <PageTitle title="Registrations" sub={`${count} ${filtered ? "matching" : "in total"}. Change a status and it saves straight away.`}>
        <Link
          href={`/admin/registrations/export${filtersToQuery(filters)}`}
          prefetch={false}
          className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-2"
        >
          <span className="ico" aria-hidden="true">download</span>
          Export CSV
        </Link>
      </PageTitle>

      <form method="get" className="mb-6 flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-surface p-4">
        <div className="grid gap-1.5">
          <label htmlFor="f-q" className="font-mono text-[11px] uppercase tracking-[0.1em] text-dim">Search</label>
          <input id="f-q" name="q" defaultValue={filters.q} placeholder="Name or email" className={`${control} w-64 max-w-full`} />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="f-programme" className="font-mono text-[11px] uppercase tracking-[0.1em] text-dim">Programme</label>
          <select id="f-programme" name="programme" defaultValue={filters.programme ?? ""} className={control}>
            <option value="">All programmes</option>
            {programmes.map((p) => (
              <option key={p.slug} value={p.slug}>{p.name}</option>
            ))}
          </select>
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="f-status" className="font-mono text-[11px] uppercase tracking-[0.1em] text-dim">Status</label>
          <select id="f-status" name="status" defaultValue={filters.status ?? ""} className={control}>
            <option value="">Any status</option>
            {REGISTRATION_STATUSES.map((s) => (
              <option key={s} value={s}>{STATUS_LABEL[s]}</option>
            ))}
          </select>
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="f-payment" className="font-mono text-[11px] uppercase tracking-[0.1em] text-dim">Payment</label>
          <select id="f-payment" name="payment" defaultValue={filters.payment ?? ""} className={control}>
            <option value="">Any payment</option>
            {PAYMENT_STATUSES.map((s) => (
              <option key={s} value={s}>{PAYMENT_LABEL[s]}</option>
            ))}
          </select>
        </div>
        <button type="submit" className="rounded-full border border-line-2 px-5 py-2.5 text-sm font-semibold hover:border-fg">
          Apply
        </button>
        {filtered && (
          <Link href="/admin/registrations" className="px-2 py-2.5 text-sm text-muted hover:text-fg">
            Clear
          </Link>
        )}
      </form>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-2 p-10 text-center text-muted">
          {filtered ? "No registrations match these filters." : "No registrations yet. They appear here as soon as someone submits the form at /register."}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full min-w-[1040px] text-left text-sm">
            <thead className="border-b border-line font-mono text-[11px] uppercase tracking-[0.1em] text-dim">
              <tr>
                <th className="px-5 py-3 font-medium">Person</th>
                <th className="px-5 py-3 font-medium">Programme</th>
                <th className="px-5 py-3 font-medium">From</th>
                <th className="px-5 py-3 font-medium">Payment</th>
                <th className="px-5 py-3 font-medium">Submitted</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="px-5 py-4">
                    <div className="font-medium text-fg">{r.fullName}</div>
                    <div className="text-muted">{r.email}</div>
                    {r.phone && <div className="text-muted">{r.phone}</div>}
                    {r.motivation && (
                      <details className="mt-2 max-w-md">
                        <summary className="cursor-pointer text-xs text-accent">Why they want to join</summary>
                        <p className="mt-2 whitespace-pre-line text-muted">{r.motivation}</p>
                      </details>
                    )}
                    <AnswerList answers={r.answers} />
                  </td>
                  <td className="px-5 py-4 text-fg">{r.programme.name}</td>
                  <td className="px-5 py-4 text-muted">
                    <div>{r.country ?? "Not given"}</div>
                    {r.church && <div className="text-dim">{r.church}</div>}
                  </td>
                  <td className="px-5 py-4">
                    <PaymentBadge status={r.paymentStatus} amountKobo={r.amountKobo} currency={r.currency} />
                    {r.paymentStatus === "PAID" && r.paidAt && <div className="mt-1.5 font-mono text-[11px] text-dim">{fmtDate(r.paidAt)}{r.paymentChannel ? ` · ${r.paymentChannel}` : ""}</div>}
                    {r.paymentReference && <div className="mt-1 max-w-[180px] truncate font-mono text-[10px] text-dim" title={r.paymentReference}>{r.paymentReference}</div>}
                  </td>
                  <td className="px-5 py-4 font-mono text-xs whitespace-nowrap text-dim">{fmtDate(r.createdAt)}</td>
                  <td className="px-5 py-4">
                    <div className="flex flex-col items-start gap-2">
                      <StatusBadge status={r.status} />
                      <StatusSelect id={r.id} status={r.status} name={r.fullName} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {count > LIMIT && (
            <p className="border-t border-line px-5 py-3 text-sm text-muted">
              Showing the latest {LIMIT} of {count}. Narrow the filters or export the CSV to see everything.
            </p>
          )}
        </div>
      )}
    </>
  );
}
