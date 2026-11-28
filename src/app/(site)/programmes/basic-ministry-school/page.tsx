import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand, StatusPill } from "@/components/site/blocks";
import { TopoCanvas } from "@/components/site/topo-canvas";
import { BMC } from "@/lib/content";
import { formatMoney } from "@/lib/money";
import { getProgramme } from "@/lib/programmes";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Basic Ministry School",
  description: "A biblical training program designed to prepare and equip the saints for a profitable ministry. Two months, online.",
};

export default async function BasicMinistrySchoolPage() {
  const p = await getProgramme("basic-ministry-school");
  if (p.published === false) notFound(); // hidden in the admin

  return (
    <>
      <section className="hero page-hero" data-hero>
        <TopoCanvas variant="hero" seed={8} className="hero-map" />
        <div className="wrap">
          <div className="hero-inner">
            <div className="crumbs" data-hero-fade>
              <Link href="/programmes">Programmes</Link>
              <span>/</span>
              <span>{p.name}</span>
            </div>
            <h1>
              Basic Ministry
              <br />
              <span className="accent">School</span>
            </h1>
            <p className="hero-sub" data-hero-fade>{p.summary}</p>
            <div className="hero-actions" data-hero-fade style={{ marginBottom: 48 }}>
              <StatusPill p={p} large />
              {p.registrationOpen && (
                <Link className="btn btn-primary btn-lg" href={`/register?programme=${p.slug}`} data-magnetic>
                  Register <span className="ico" aria-hidden="true">arrow_forward</span>
                </Link>
              )}
            </div>
          </div>
          <dl className="facts" data-hero-fade style={{ "--cols": p.feeKobo > 0 ? 4 : 3 } as React.CSSProperties}>
            <div className="fact">
              <dt>Duration</dt>
              <dd>
                {p.duration}
                <small>{p.schedule}</small>
              </dd>
            </div>
            <div className="fact">
              <dt>Venue</dt>
              <dd>
                {p.format}
                <small>Details are shared with registered participants</small>
              </dd>
            </div>
            <div className="fact">
              <dt>Core focus</dt>
              <dd>
                Purpose, Ministry, Missions
                <small>{p.tagline}</small>
              </dd>
            </div>
            {p.feeKobo > 0 && (
              <div className="fact">
                <dt>Registration fee</dt>
                <dd>
                  {formatMoney(p.feeKobo, p.currency)}
                  <small>Paid online when you register</small>
                </dd>
              </div>
            )}
          </dl>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <p className="statement scrub" data-scrub>
            You were not called merely to serve. You were called to <span className="hl">grow, to lead, and to make an impact.</span>
          </p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="two-col">
            <h2 className="h2" data-lines>
              From called to equipped
            </h2>
            <div className="stack-text" data-stagger>
              <p>
                The <strong>Basic Ministry Course (BMC)</strong> is carefully designed to move you from called to equipped.
              </p>
              <p>{BMC.intro}</p>
              <p>
                It moves you from uncertainty to clarity, from zeal to effectiveness, and from potential to purposeful service.
              </p>
            </div>
          </div>

          <div className="stack" data-stack>
            {BMC.journey.map((j, i) => (
              <article key={j.to} className={`stack-card s${i + 1}`} style={{ "--i": i } as React.CSSProperties}>
                <span className="n">
                  0{i + 1} / 0{BMC.journey.length}
                </span>
                <div>
                  <div className="from">
                    <s>{j.from}</s>
                    <span className="ico" aria-hidden="true">arrow_forward</span>
                  </div>
                  <h3>{j.to}</h3>
                </div>
                <p>{j.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2 className="h2" data-lines>
            Core focus
          </h2>
          <div className="focus" data-focus>
            {BMC.focus.map((f, i) => (
              <div className="focus-row" key={f}>
                <span className="k">0{i + 1}</span>
                <b>{f}</b>
                <span className="ico" aria-hidden="true">north_east</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <h2 className="h2" data-lines>
              What you will study
            </h2>
            <p className="lede" data-fade>
              Ministry, leadership, spiritual gifts and the principles of faithful stewardship, taught by a carefully selected faculty of tutors.
            </p>
          </div>
          <ul className="subjects" data-subjects>
            {BMC.subjects.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <h2 className="h2" data-lines>
            Requirements
          </h2>
          <div className="reqs" data-stagger>
            {BMC.requirements.map((r) => (
              <article className="req" key={r.title}>
                <span className="ico" aria-hidden="true">{r.icon}</span>
                <h3>{r.title}</h3>
                <p>{r.title === "Registration window" ? (p.registrationOpen ? "Registration is open now." : `${p.registrationNote}.`) : r.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <CtaBand
        title={BMC.closing}
        body={
          p.registrationOpen
            ? "Registration is open. Secure your place in the next Basic Ministry School."
            : `${p.registrationNote}. Registration is compulsory, so check back when the window opens.`
        }
        actions={
          p.registrationOpen
            ? [
                { href: `/register?programme=${p.slug}`, label: "Register", primary: true },
                { href: "/programmes/school-of-apologetics", label: "School of Apologetics" },
              ]
            : [{ href: "/programmes/school-of-apologetics", label: "School of Apologetics", primary: true }]
        }
      />
    </>
  );
}
