import Link from "next/link";
import { CtaBand, Marquee, ProgrammeCard } from "@/components/site/blocks";
import { TopoCanvas } from "@/components/site/topo-canvas";
import { SITE, TRAINING_FORMAT } from "@/lib/content";
import { EventCard } from "@/components/site/event-card";
import { getPublishedEvents } from "@/lib/events";
import { getProgrammes } from "@/lib/programmes";
import { BriefingIllustration, HuddleIllustration, RouteIllustration, TargetIllustration } from "@/components/site/illustrations";

// Programme status is edited in /admin, so always render fresh.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [programmes, { upcoming }] = await Promise.all([getProgrammes(), getPublishedEvents()]);
  const [classes, tests, project, group] = TRAINING_FORMAT;

  return (
    <>
      {/* Hero: a live topographic mission map; the route runs Purpose → Ministry → Missions */}
      <section className="hero" data-hero>
        <TopoCanvas variant="hero" seed={23} route className="hero-map" />
        <div className="hero-meta tr" data-hero-fade>
          {SITE.scripture}
          <br />
          Online academy
        </div>
        <div className="wrap">
          <div className="hero-inner">
            <div className="eyebrow" data-hero-fade>{SITE.name}</div>
            <h1 className="long">
              You are called by grace,
              <br />
              but training prepares you
              <br />
              <span className="accent">for fruitful service.</span>
            </h1>
            <p className="hero-sub" data-hero-fade>
              An apostolic and prophetic academy equipping an elite army of Spirit-filled non-conformists for the advancement of the Kingdom.
            </p>
            <div className="hero-actions" data-hero-fade>
              <Link className="btn btn-primary btn-lg" href="#programmes" data-magnetic>
                Explore programmes <span className="ico" aria-hidden="true">arrow_forward</span>
              </Link>
              <Link className="btn btn-ghost btn-lg" href="#mandate">
                Our mandate
              </Link>
            </div>
          </div>
        </div>
        <div className="hero-meta br" data-hero-fade>
          <div className="scroll-cue">
            <span>Scroll</span>
            <i />
          </div>
        </div>
      </section>

      {/* Mandate: words light up as you read */}
      <section className="section mandate" id="mandate" data-pin>
        <div className="wrap">
          <div className="mandate-side">
            <p>
              Our mandate
              <br />
              {SITE.scripture}
            </p>
          </div>
          <p className="scrub" data-scrub>
            Every army has two major squads: a general squad for general duties and a <span className="hl">special operations squad</span> trained for specialized
            missions. Our goal is to partner with God in equipping His special operations squad for Kingdom missions on earth.
          </p>
        </div>
      </section>

      {/* Two squads: the special operations panel takes over as you scroll */}
      <section className="section squads" data-squads aria-label="The two squads">
        <div className="wrap">
          <div className="squads-grid">
            <article className="squad general">
              <TopoCanvas variant="mute" seed={4} />
              <div>
                <div className="tag">Squad one</div>
                <h3>General squad</h3>
              </div>
              <p>For general duties.</p>
            </article>
            <article className="squad special">
              <TopoCanvas variant="amber" seed={9} />
              <div className="stamp" aria-hidden="true">SOMMA</div>
              <div>
                <div className="tag">Squad two</div>
                <h3>Special operations squad</h3>
              </div>
              <p>Trained for specialized missions. This is the squad SOMMA exists to equip.</p>
            </article>
          </div>
        </div>
      </section>

      {/* Programmes */}
      <section className="section" id="programmes">
        <div className="wrap">
          <div className="programs-head">
            <h2 className="h2" data-lines>
              Programmes in the Academy
            </h2>
            <p className="lede" data-fade>
              Every school runs online. Choose the training that fits your assignment.
            </p>
          </div>
          <div className="programs" data-programs>
            {programmes.map((p, i) => (
              <ProgrammeCard key={p.slug} p={p} seed={11 + i * 6} />
            ))}
          </div>
        </div>
      </section>

      {upcoming.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="programs-head">
              <h2 className="h2" data-lines>
                Upcoming events
              </h2>
              <Link className="program-link" href="/events">
                All events <span className="ico" aria-hidden="true">arrow_forward</span>
              </Link>
            </div>
            <div className="events-grid" data-programs>
              {upcoming.slice(0, 3).map((e) => (
                <EventCard key={e.id} e={e} />
              ))}
            </div>
          </div>
        </section>
      )}

      <Marquee words={["Purpose", "Ministry", "Missions", "Apologetics"]} />

      {/* How training works */}
      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <h2 className="h2" data-lines>
              How the academy trains
            </h2>
            <p className="lede" data-fade>
              With a carefully selected faculty of tutors, a wide range of subjects is taught in an atmosphere of{" "}
              <strong>tangible supply and demonstrations of the Spirit.</strong>
            </p>
          </div>
          <div className="bento" data-bento>
            <article className="cell c-a">
              <div className="ill-slot">
                <BriefingIllustration />
              </div>
              <div>
                <h3>{classes.title}</h3>
                <p>{classes.body}</p>
              </div>
            </article>
            <article className="cell c-b">
              <TargetIllustration />
              <div>
                <h3>{tests.title}</h3>
                <p>{tests.body}</p>
              </div>
            </article>
            <article className="cell c-c">
              <TopoCanvas variant="mute" seed={31} />
              <div className="ill-slot" style={{ margin: "8px 0 16px", minHeight: 150 }}>
                <RouteIllustration />
              </div>
              <div>
                <h3>{project.title}</h3>
                <p>{project.body}</p>
              </div>
            </article>
            <article className="cell c-d">
              <div>
                <h3>{group.title}</h3>
                <p>{group.body}</p>
              </div>
              <HuddleIllustration />
            </article>
          </div>
        </div>
      </section>

      <CtaBand
        title="Your calling deserves preparation."
        body="Choose your school and secure your place. The Young Ministers Training School is free to join on Telegram."
        actions={[
          { href: "/register", label: "Register", primary: true },
          { href: "#programmes", label: "Explore programmes" },
        ]}
      />
    </>
  );
}
