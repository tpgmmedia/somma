import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand, StatusPill } from "@/components/site/blocks";
import { TopoCanvas } from "@/components/site/topo-canvas";
import { APOLOGETICS } from "@/lib/content";
import { getProgramme } from "@/lib/programmes";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "School of Apologetics",
  description: "A weeklong online training that equips believers to understand, articulate, and defend the Christian faith. Five modules, twelve sessions.",
};

export default async function SchoolOfApologeticsPage() {
  const p = await getProgramme("school-of-apologetics");
  const registerHref = `/register?programme=${p.slug}`;

  return (
    <>
      <section className="hero page-hero" data-hero>
        <TopoCanvas variant="hero" seed={41} className="hero-map" />
        <div className="wrap">
          <div className="hero-inner">
            <div className="crumbs" data-hero-fade>
              <Link href="/#programmes">Programmes</Link>
              <span>/</span>
              <span>{p.name}</span>
            </div>
            <h1>
              School of
              <br />
              <span className="accent">Apologetics</span>
            </h1>
            <p className="hero-sub" data-hero-fade>{APOLOGETICS.question}</p>
            <div className="hero-actions" data-hero-fade style={{ marginBottom: 48 }}>
              {p.registrationOpen ? (
                <Link className="btn btn-primary btn-lg" href={registerHref} data-magnetic>
                  Register <span className="ico" aria-hidden="true">arrow_forward</span>
                </Link>
              ) : (
                <StatusPill p={p} large />
              )}
              <Link className="btn btn-ghost btn-lg" href="#modules">
                See the modules
              </Link>
            </div>
          </div>
          <dl className="facts" data-hero-fade>
            <div className="fact">
              <dt>Duration</dt>
              <dd>
                {p.duration}
                <small>{p.format}</small>
              </dd>
            </div>
            <div className="fact">
              <dt>Sessions</dt>
              <dd>
                <span data-count={APOLOGETICS.sessions}>{APOLOGETICS.sessions}</span>
                <small>Intensive sessions</small>
              </dd>
            </div>
            <div className="fact">
              <dt>Modules</dt>
              <dd>
                <span data-count={APOLOGETICS.modules.length}>{APOLOGETICS.modules.length}</span>
                <small>From foundations to Gospel communication</small>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="two-col">
            <h2 className="h2" data-lines>
              Understand. Articulate. Defend.
            </h2>
            <div className="stack-text" data-stagger>
              <p>
                <strong>{APOLOGETICS.intro}</strong>
              </p>
              {APOLOGETICS.points.map((pt) => (
                <p key={pt}>{pt}</p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Modules pan sideways while you scroll down */}
      <section className="hpan" id="modules" data-hpan>
        <div className="wrap modules-intro">
          <h2 className="h2" data-lines>
            Five modules
          </h2>
          <p className="lede" data-fade>
            {APOLOGETICS.sessions} intensive sessions across one week, online.
          </p>
        </div>
        <div className="hpan-track">
          {APOLOGETICS.modules.map((m, i) => (
            <article className="module" key={m}>
              <div className="num" aria-hidden="true">{i + 1}</div>
              <div>
                <div className="k">Module {i + 1}</div>
                <h3>{m}</h3>
              </div>
            </article>
          ))}
          <article className="module end">
            <div className="k">{p.duration} · {p.format}</div>
            <h3>{APOLOGETICS.closing}</h3>
            {p.registrationOpen ? (
              <Link className="btn btn-dark" href={registerHref} style={{ alignSelf: "flex-start" }}>
                Register <span className="ico" aria-hidden="true">arrow_forward</span>
              </Link>
            ) : (
              <span className="mono">{p.registrationNote}</span>
            )}
          </article>
        </div>
        <div className="wrap">
          <div className="hpan-progress" aria-hidden="true">
            <span className="idx">01</span>
            <span className="rail">
              <i />
            </span>
            <span>0{APOLOGETICS.modules.length}</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <p className="quote scrub" data-scrub>
            This is more than acquiring knowledge. It is about building a faith that is <span className="hl">informed, grounded, and able to stand.</span>
          </p>
        </div>
      </section>

      <CtaBand
        title="Become a confident defender of the faith."
        body={p.registrationOpen ? "A weeklong online training. Five modules, twelve intensive sessions. Registration is open." : `${p.registrationNote}.`}
        actions={
          p.registrationOpen
            ? [
                { href: registerHref, label: "Register", primary: true },
                { href: "/programmes/basic-ministry-school", label: "Basic Ministry School" },
              ]
            : [{ href: "/programmes/basic-ministry-school", label: "Basic Ministry School", primary: true }]
        }
      />
    </>
  );
}
