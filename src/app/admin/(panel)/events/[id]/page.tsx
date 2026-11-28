import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteEvent, setAttendeeStatus, setEventPublished } from "@/app/admin/events/actions";
import { CopyLink } from "@/components/admin/copy-link";
import { EventForm } from "@/components/admin/event-form";
import { PageTitle, PaymentBadge, fmtDate } from "@/components/admin/ui";
import { adminOrNull } from "@/lib/admin";
import { db } from "@/lib/db";
import { TIMEZONES, parseSpeakers, utcToZonedLocal } from "@/lib/events";
import { formatMoney } from "@/lib/money";
import { mediaUrl, storageEnabled } from "@/lib/storage";
import { AnswerList } from "@/components/admin/answer-list";
import { parseFields } from "@/lib/form-fields";

export const metadata = { title: "Manage event" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ManageEventPage({ params, searchParams }: Props) {
  if (!(await adminOrNull())) return null;
  const { id } = await params;
  const created = (await searchParams).created === "1";
  const e = await db.event.findUnique({ where: { id }, include: { registrations: { orderBy: { createdAt: "desc" } } } });
  if (!e) notFound();

  const path = `/events/${e.slug}`;
  const active = e.registrations.filter((r) => r.status === "CONFIRMED");
  const paid = active.filter((r) => r.paymentStatus === "PAID");
  const collected = paid.reduce((n, r) => n + r.amountKobo, 0);

  return (
    <>
      <Link href="/admin/events" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
        ← All events
      </Link>
      <PageTitle title={e.title} sub={e.published ? "Published. Anyone with the link can view and register." : "Draft. Only you can see it, through the preview link."}>
        <div className="flex flex-wrap gap-2">
          <form action={setEventPublished}>
            <input type="hidden" name="id" value={e.id} />
            <input type="hidden" name="published" value={e.published ? "false" : "true"} />
            <button type="submit" className={`rounded-full px-5 py-2.5 text-sm font-semibold ${e.published ? "border border-line-2 hover:border-fg" : "bg-accent text-on-accent hover:bg-accent-2"}`}>
              {e.published ? "Unpublish" : "Publish now"}
            </button>
          </form>
        </div>
      </PageTitle>

      {created && <div className="mb-6 rounded-xl border border-ok/40 bg-ok/10 px-4 py-3 text-sm text-ok">Event created. Add a flyer if you have one, then publish it.</div>}

      <section className="mb-8 grid gap-4 rounded-2xl border border-line bg-surface p-6 md:grid-cols-[1fr_auto] md:items-center">
        <div className="min-w-0">
          <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-dim">Event link</div>
          <div className="mt-1 truncate font-mono text-sm text-fg">{path}</div>
          <div className="mt-2 text-sm text-muted">
            {active.length}
            {e.capacity ? ` of ${e.capacity}` : ""} registered
            {e.feeKobo > 0 ? ` · ${paid.length} paid · ${formatMoney(collected, e.currency)} collected` : ""}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyLink path={path} label={e.published ? "Copy link" : "Copy link (works once published)"} />
          <a href={e.published ? path : `${path}?preview=${e.id}`} target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-full border border-line-2 px-4 py-2 text-sm font-medium hover:border-fg">
            <span className="ico" style={{ fontSize: 18 }} aria-hidden="true">visibility</span>
            {e.published ? "Open page" : "Preview"}
          </a>
        </div>
      </section>

      <EventForm
        timezones={TIMEZONES}
        storage={storageEnabled()}
        v={{
          id: e.id,
          title: e.title,
          slug: e.slug,
          tagline: e.tagline,
          description: e.description,
          starts: utcToZonedLocal(e.startsAt, e.timezone),
          ends: e.endsAt ? utcToZonedLocal(e.endsAt, e.timezone) : "",
          timezone: e.timezone,
          location: e.location,
          joinDetails: e.joinDetails ?? "",
          fee: String(e.feeKobo / 100),
          currency: e.currency,
          capacity: e.capacity ? String(e.capacity) : "",
          registrationOpen: e.registrationOpen,
          published: e.published,
          speakers: parseSpeakers(e.speakers).map((s) => ({ ...s, photoUrl: mediaUrl(s.photo) })),
          coverImage: mediaUrl(e.coverImage),
          formFields: parseFields(e.formFields),
        }}
      />

      <div className="mt-12 mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-display text-3xl font-extrabold uppercase">Attendees</h2>
        {e.registrations.length > 0 && (
          <a href={`/admin/events/${e.id}/export`} className="inline-flex items-center gap-2 rounded-full border border-line-2 px-4 py-2 text-sm font-medium hover:border-fg">
            <span className="ico" style={{ fontSize: 18 }} aria-hidden="true">download</span>
            Export CSV
          </a>
        )}
      </div>
      {e.registrations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-2 p-8 text-center text-muted">No one has registered yet. Share the link to get started.</div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-line font-mono text-[11px] uppercase tracking-[0.1em] text-dim">
              <tr>
                <th className="px-5 py-3 font-medium">Person</th>
                <th className="px-5 py-3 font-medium">Church</th>
                <th className="px-5 py-3 font-medium">Payment</th>
                <th className="px-5 py-3 font-medium">Registered</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {e.registrations.map((r) => (
                <tr key={r.id} className={`align-top ${r.status === "CANCELLED" ? "opacity-50" : ""}`}>
                  <td className="px-5 py-4">
                    <div className="font-medium">{r.fullName}</div>
                    <div className="text-muted">{r.email}</div>
                    {r.phone && <div className="text-muted">{r.phone}</div>}
                    <AnswerList answers={r.answers} />
                  </td>
                  <td className="px-5 py-4 text-muted">{r.church ?? "Not given"}</td>
                  <td className="px-5 py-4">
                    <PaymentBadge status={r.paymentStatus} amountKobo={r.amountKobo} currency={r.currency} />
                    {r.paidAt && <div className="mt-1.5 font-mono text-[11px] text-dim">{fmtDate(r.paidAt)}</div>}
                  </td>
                  <td className="px-5 py-4 font-mono text-xs whitespace-nowrap text-dim">{fmtDate(r.createdAt)}</td>
                  <td className="px-5 py-4">
                    <form action={setAttendeeStatus}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="status" value={r.status === "CONFIRMED" ? "CANCELLED" : "CONFIRMED"} />
                      <button type="submit" className="rounded-full border border-line-2 px-3 py-1.5 text-xs font-medium hover:border-fg">
                        {r.status === "CONFIRMED" ? "Cancel registration" : "Restore"}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <details className="mt-12 rounded-2xl border border-bad/30 p-5">
        <summary className="cursor-pointer text-sm font-semibold text-bad">Delete this event</summary>
        {e.registrations.length > 0 ? (
          <p className="mt-3 text-sm text-muted">This event has registrations, so it cannot be deleted. Unpublish it instead to take it off the site.</p>
        ) : (
          <form action={deleteEvent} className="mt-3 flex flex-wrap items-center gap-3">
            <input type="hidden" name="id" value={e.id} />
            <p className="text-sm text-muted">This permanently removes the event and its page.</p>
            <button type="submit" className="rounded-full bg-bad px-4 py-2 text-sm font-semibold text-bg">Delete permanently</button>
          </form>
        )}
      </details>
    </>
  );
}
