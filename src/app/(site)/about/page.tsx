import type { Metadata } from "next";
import { CtaBand, PageHero } from "@/components/site/blocks";
import { TopoCanvas } from "@/components/site/topo-canvas";
import { ABOUT, BMC, SITE } from "@/lib/content";

export const metadata: Metadata = {
  title: "About",
  description: SITE.description,
};

export default function AboutPage() {
  return (
    <>
      <PageHero crumb={{ href: "/", label: "Home" }} title="About the" accent="Academy" sub={SITE.description} seed={64} />

      <section className="section">
        <div className="wrap">
          <div className="two-col">
            <h2 className="h2" data-lines>
              Who we are
            </h2>
            <div className="stack-text" data-stagger>
              <p>
                <strong>{ABOUT.intro}</strong>
              </p>
              <p>{BMC.intro}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section mandate" data-pin>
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

      <section className="section">
        <div className="wrap">
          <figure className="verse" data-fade>
            <TopoCanvas variant="amber" seed={77} />
            <blockquote>“{ABOUT.model.verse}”</blockquote>
            <figcaption>{ABOUT.model.ref}</figcaption>
          </figure>
          <p className="lede" data-fade style={{ marginTop: 40 }}>
            {ABOUT.model.body}
          </p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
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
          <h2 className="h2" data-lines>
            How we train
          </h2>
          <div className="reqs" data-stagger>
            {ABOUT.pillars.map((p) => (
              <article className="req" key={p.title}>
                <span className="ico" aria-hidden="true">{p.icon}</span>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <CtaBand
        title={SITE.tagline}
        body="Two schools, both online. Find the training that fits your assignment."
        actions={[
          { href: "/programmes", label: "Explore programmes", primary: true },
          { href: "/contact", label: "Contact us" },
        ]}
      />
    </>
  );
}
