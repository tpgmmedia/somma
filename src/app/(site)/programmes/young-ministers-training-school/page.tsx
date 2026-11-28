import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand, StatusPill } from "@/components/site/blocks";
import { EventCard } from "@/components/site/event-card";
import { TopoCanvas } from "@/components/site/topo-canvas";
import { YMTS } from "@/lib/content";
import { getYmtsEvents } from "@/lib/events";
import { getProgramme } from "@/lib/programmes";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Young Ministers Training School",
  description:
    "YMTS is a free monthly online training of SOMMA, equipping ministers for accuracy, maturity, and profitability in ministry. Join the community on Telegram.",
};

export default async function YoungMinistersTrainingSchoolPage() {
  const [p, editions] = await Promise.all([getProgramme(YMTS.slug), getYmtsEvents()]);
  if (p.published === false) notFound(); // hidden in the admin
  const registerHref = `/register?programme=${p.slug}`;

  return (
    <>
      <section className="hero page-hero" data-hero>
        <TopoCanvas variant="hero" seed={63} className="hero-map" />
        <div className="wrap">
          <div className="hero-inner">
            <div className="crumbs" data-hero-fade>
              <Link href="/programmes">Programmes</Link>
              <span>/</span>
              <span>{p.name}</span>
            </div>
            <h1>
              Young Ministers
              <br />
              <span className="accent">Training School</span>
            </h1>
            <p className="hero-sub" data-hero-fade>{p.summary}</p>
            <div className="hero-actions" data-hero-fade style={{ marginBottom: 48 }}>
              <a className="btn btn-primary btn-lg" href={YMTS.telegram} target="_blank" rel="noopener noreferrer" data-magnetic>
                Join us on Telegram <span className="ico" aria-hidden="true">north_east</span>
              </a>
              {p.registrationOpen ? (
                <Link className="btn btn-ghost btn-lg" href={registerHref}>
                  Register
                </Link>
              ) : (
                <StatusPill p={p} large />
              )}
            </div>
          </div>
          <dl className="facts" data-hero-fade>
            <div className="fact">
              <dt>Rhythm</dt>
              <dd>
                {p.schedule}
                <small>
                  {p.format} training sessions
                </small>
              </dd>
            </div>
            <div className="fact">
              <dt>Fee</dt>
              <dd>
                Free
                <small>Open to ministers and believers</small>
              </dd>
            </div>
            <div className="fact">
              <dt>Community</dt>
              <dd>
                Telegram
                <small>t.me/SOMMAYMTS</small>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <p className="statement scrub" data-scrub>
            Equipping ministers for <span className="hl">accuracy, maturity, and profitability</span> in ministry.
          </p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="two-col">
            <h2 className="h2" data-lines>
              For the work of the ministry
            </h2>
            <div className="stack-text" data-stagger>
              <p>
                <strong>{YMTS.intro}</strong>
              </p>
              <p>{YMTS.formation}</p>
              <p>{YMTS.free}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <h2 className="h2" data-lines>
              Ministers who are
            </h2>
            <p className="lede" data-fade>
              Our training sessions are designed to cultivate ministers who are grounded, strengthened, purified, stirred and guided.
            </p>
          </div>
          <ol className="marks" data-stagger>
            {YMTS.marks.map((m, i) => (
              <li key={m.word}>
                <span className="k">0{i + 1}</span>
                <b>{m.word}</b>
                <span className="rest">{m.rest}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {editions.upcoming.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <h2 className="h2" data-lines>
              Next edition
            </h2>
            <div className="events-grid" data-stagger style={{ marginTop: 40 }}>
              {editions.upcoming.map((e) => (
                <EventCard key={e.id} e={e} />
              ))}
            </div>
          </div>
        </section>
      )}

      {editions.past.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }} id="past-editions">
          <div className="wrap">
            <div className="section-head">
              <h2 className="h2" data-lines>
                Past editions
              </h2>
              <p className="lede" data-fade>
                A new subject every month, taught live on the YMTS Telegram channel.
              </p>
            </div>
            <div className="events-grid compact" data-stagger style={{ marginTop: 40 }}>
              {editions.past.map((e) => (
                <EventCard key={e.id} e={e} past />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <p className="quote scrub" data-scrub>
            Join a growing company of ministers committed to <span className="hl">learning, growth, and faithful service.</span>
          </p>
        </div>
      </section>

      <CtaBand
        title="Join the YMTS community."
        body={YMTS.invite}
        actions={[
          { href: YMTS.telegram, label: "Join us on Telegram", primary: true, external: true },
          { href: "/programmes", label: "Other programmes" },
        ]}
      />
    </>
  );
}
