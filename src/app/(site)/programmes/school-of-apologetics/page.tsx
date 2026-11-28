import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand, FaqList, StatusPill } from "@/components/site/blocks";
import { TopoCanvas } from "@/components/site/topo-canvas";
import { APOLOGETICS } from "@/lib/content";
import { formatMoney } from "@/lib/money";
import { getProgramme } from "@/lib/programmes";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "School of Apologetics",
  description: "A weeklong online training that equips believers to understand, articulate, and defend the Christian faith. Five modules, 11 lectures.",
};

export default async function SchoolOfApologeticsPage() {
  const p = await getProgramme("school-of-apologetics");
  if (p.published === false) notFound(); // hidden in the admin
  const registerHref = `/register?programme=${p.slug}`;

  return (
    <>
      <section className="hero page-hero" data-hero>
        <TopoCanvas variant="hero" seed={41} className="hero-map" />
        <div className="wrap">
          <div className="hero-inner">
            <div className="crumbs" data-hero-fade>
              <Link href="/programmes">Programmes</Link>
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
          <dl className="facts" data-hero-fade style={{ "--cols": p.feeKobo > 0 ? 4 : 3 } as React.CSSProperties}>
            <div className="fact">
              <dt>Dates</dt>
              <dd>
                {p.schedule}
                <small>
                  {p.duration}, {p.format.toLowerCase()}
                </small>
              </dd>
            </div>
            <div className="fact">
              <dt>Lectures</dt>
              <dd>
                <span data-count={APOLOGETICS.lectures}>{APOLOGETICS.lectures}</span>
                <small>Live, with recordings if you miss one</small>
              </dd>
            </div>
            <div className="fact">
              <dt>Modules</dt>
              <dd>
                <span data-count={APOLOGETICS.modules.length}>{APOLOGETICS.modules.length}</span>
                <small>From foundations to Gospel communication</small>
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
            {APOLOGETICS.lectures} lectures across one week, online.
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
          <div className="section-head">
            <h2 className="h2" data-lines>
              Facilitators
            </h2>
            <p className="lede" data-fade>
              In partnership with <strong>{APOLOGETICS.partner}</strong>.
            </p>
          </div>
          <ul className="facilitators" data-stagger>
            {APOLOGETICS.facilitators.map((f) => (
              <li key={f.name}>
                <div className="avatar">
                  {f.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={f.photo} alt={`Portrait of ${f.name}`} width={240} height={240} loading="lazy" />
                  ) : (
                    <span aria-hidden="true">{f.name.split(" ").map((w) => w[0]).join("")}</span>
                  )}
                </div>
                <b>{f.name}</b>
                <span className="role">{f.role}</span>
                {f.note && <span className="note">{f.note}</span>}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <p className="quote scrub" data-scrub>
            This is more than acquiring knowledge. It is about building a faith that is <span className="hl">informed, grounded, and able to stand.</span>
          </p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }} id="faq">
        <div className="wrap">
          <div className="section-head" style={{ marginBottom: 40 }}>
            <h2 className="h2" data-lines>
              Frequently asked questions
            </h2>
            <p className="lede" data-fade>
              Registration, payment, certificates and what happens if you miss a lecture.
            </p>
          </div>
          <FaqList items={APOLOGETICS.faq} />
        </div>
      </section>

      <CtaBand
        title="Become a confident defender of the faith."
        body={p.registrationOpen ? `${p.schedule}, online. Five modules, ${APOLOGETICS.lectures} lectures.${p.feeKobo > 0 ? ` Registration fee ${formatMoney(p.feeKobo, p.currency)}.` : ""}` : `${p.registrationNote}.`}
        actions={
          p.registrationOpen
            ? [
                { href: registerHref, label: "Register", primary: true },
                { href: "#faq", label: "Read the FAQ" },
              ]
            : [{ href: "/programmes", label: "Other programmes", primary: true }]
        }
      />
    </>
  );
}
