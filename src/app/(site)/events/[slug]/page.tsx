import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Countdown } from "@/components/site/countdown";
import { EventRegisterForm } from "@/components/site/event-register-form";
import { ShareButtons } from "@/components/site/share-buttons";
import { TopoCanvas } from "@/components/site/topo-canvas";
import { formatEventDate, getEventBySlug, isPast, parseSpeakers, seatsLeft } from "@/lib/events";
import { paymentsEnabled } from "@/lib/flutterwave";
import { formatMoney } from "@/lib/money";
import { mediaUrl } from "@/lib/storage";
import { parseFields } from "@/lib/form-fields";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

async function load(slug: string, preview?: string | string[]) {
  const e = await getEventBySlug(slug);
  // Drafts are visible only through the admin's preview link (?preview=<event id>).
  if (!e || (!e.published && preview !== e.id)) return null;
  return e;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const e = await load((await params).slug, (await searchParams).preview);
  if (!e) return { title: "Event not found" };
  const { dateText } = formatEventDate(e.startsAt, e.endsAt, e.timezone);
  const description = `${dateText} · ${e.location}. ${e.tagline || e.description.slice(0, 140)}`;
  const img = mediaUrl(e.coverImage);
  return {
    title: e.title,
    description,
    robots: e.published ? undefined : { index: false },
    openGraph: { title: e.title, description, type: "website", ...(img ? { images: [img] } : {}) },
    twitter: { card: img ? "summary_large_image" : "summary", title: e.title, description },
  };
}

export default async function EventPage({ params, searchParams }: Props) {
  const e = await load((await params).slug, (await searchParams).preview);
  if (!e) notFound();

  const { dateText, timeText } = formatEventDate(e.startsAt, e.endsAt, e.timezone);
  const img = mediaUrl(e.coverImage);
  const speakers = parseSpeakers(e.speakers);
  const fee = e.feeKobo > 0 ? formatMoney(e.feeKobo, e.currency) : null;
  const seats = seatsLeft(e);
  const ended = isPast(e);
  const full = seats === 0;
  const open = e.registrationOpen && !ended && !full;
  const paragraphs = e.description.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const payments = await paymentsEnabled();
  const gcal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title)}&dates=${[e.startsAt, e.endsAt ?? new Date(e.startsAt.getTime() + 7200000)]
    .map((d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""))
    .join("/")}&location=${encodeURIComponent(e.location)}`;

  return (
    <>
      {!e.published && <div className="preview-bar">Preview: this event is not published yet. Only people with this link can see it.</div>}

      <section className="hero page-hero event-hero" data-hero>
        <TopoCanvas variant="hero" seed={e.slug.length * 13} className="hero-map" />
        <div className="wrap">
          <div className="event-hero-grid">
            <div className="hero-inner">
              <div className="crumbs" data-hero-fade>
                <Link href="/events">Events</Link>
                <span>/</span>
                <span>{dateText}</span>
              </div>
              <h1>{e.title}</h1>
              {e.tagline && (
                <p className="hero-sub" data-hero-fade>
                  {e.tagline}
                </p>
              )}
              <div className="hero-actions" data-hero-fade>
                {open ? (
                  <Link className="btn btn-primary btn-lg" href="#register" data-magnetic>
                    Register{fee ? ` · ${fee}` : ""} <span className="ico" aria-hidden="true">arrow_forward</span>
                  </Link>
                ) : (
                  <span className="status closed" style={{ height: 64, padding: "0 20px 0 16px" }}>
                    <span className="dot" />
                    {ended ? "This event has ended" : full ? "Fully booked" : "Registration closed"}
                  </span>
                )}
                <a className="btn btn-ghost btn-lg" href={`/events/${e.slug}/calendar`}>
                  <span className="ico" aria-hidden="true">calendar_month</span> Add to calendar
                </a>
              </div>
              <div data-hero-fade style={{ marginTop: 32 }}>
                <Countdown startsAt={e.startsAt.toISOString()} endsAt={e.endsAt?.toISOString()} />
              </div>
            </div>
            {img && (
              <figure className="event-poster" data-hero-fade>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img} alt={`${e.title} flyer`} />
              </figure>
            )}
          </div>
          <dl className="facts" data-hero-fade style={{ "--cols": seats !== null ? 4 : 3, marginTop: 48 } as React.CSSProperties}>
            <div className="fact">
              <dt>Date</dt>
              <dd>
                {dateText}
                <small>{timeText}</small>
              </dd>
            </div>
            <div className="fact">
              <dt>Where</dt>
              <dd>
                {e.location}
                <small>{e.joinDetails ? "Joining details are shared after registration" : " "}</small>
              </dd>
            </div>
            <div className="fact">
              <dt>Registration</dt>
              <dd>
                {fee ?? "Free"}
                <small>{fee ? (payments ? "Paid securely online" : "Payment details follow by email") : "Registration required"}</small>
              </dd>
            </div>
            {seats !== null && (
              <div className="fact">
                <dt>Seats left</dt>
                <dd>
                  <span data-count={seats}>{seats}</span>
                  <small>of {e.capacity}</small>
                </dd>
              </div>
            )}
          </dl>
        </div>
      </section>

      {paragraphs.length > 0 && (
        <section className="section">
          <div className="wrap">
            <div className="two-col">
              <h2 className="h2" data-lines>
                About this event
              </h2>
              <div className="stack-text" data-stagger>
                {paragraphs.map((p, i) => (
                  <p key={i}>{i === 0 ? <strong>{p}</strong> : p}</p>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {speakers.length > 0 && (
        <section className="section" style={{ paddingTop: paragraphs.length ? 0 : undefined }}>
          <div className="wrap">
            <h2 className="h2" data-lines>
              {speakers.length === 1 ? "Speaker" : "Speakers"}
            </h2>
            <ul className="facilitators" data-stagger>
              {speakers.map((s) => (
                <li key={s.name}>
                  <div className="avatar">
                    {s.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={mediaUrl(s.photo)!} alt={`Portrait of ${s.name}`} width={240} height={240} loading="lazy" />
                    ) : (
                      <span aria-hidden="true">
                        {s.name
                          .split(/\s+/)
                          .map((w) => w[0])
                          .slice(0, 2)
                          .join("")}
                      </span>
                    )}
                  </div>
                  <b>{s.name}</b>
                  {s.role && <span className="role">{s.role}</span>}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="section" id="register" style={{ paddingTop: 0 }}>
        <div className="wrap register-grid">
          <aside className="register-aside">
            <div className="prog-pill">
              <b>{e.title}</b>
              <span>{dateText}</span>
              <span>{timeText}</span>
              <span>{e.location}</span>
              <span>{fee ? `Fee: ${fee}` : "Free to attend"}</span>
              <a href={gcal} target="_blank" rel="noopener" className="program-link" style={{ fontSize: 15 }}>
                Add to Google Calendar <span className="ico" aria-hidden="true">north_east</span>
              </a>
            </div>
            <div className="prog-pill">
              <b>Share this event</b>
              <ShareButtons path={`/events/${e.slug}`} title={e.title} />
            </div>
          </aside>
          {open ? (
            <div>
              <h2 className="h3" style={{ marginBottom: 28 }}>Register</h2>
              <EventRegisterForm eventId={e.id} feeText={fee} paymentsEnabled={payments} fields={parseFields(e.formFields)} />
            </div>
          ) : (
            <div className="success" style={{ borderColor: "var(--line-2)", background: "var(--surface)" }}>
              <h2>{ended ? "This event has ended" : full ? "Fully booked" : "Registration closed"}</h2>
              <p>{ended ? "Thank you to everyone who took part. See what is coming up next." : "Registration is not available right now. Contact us if you have questions."}</p>
              <div className="hero-actions">
                <Link className="btn btn-ghost" href="/events">Upcoming events</Link>
                <Link className="btn btn-ghost" href="/contact">Contact us</Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
