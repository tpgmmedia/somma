import { Fragment } from "react";
import Link from "next/link";
import { JOIN_LINKS, type FaqItem, type ProgrammeView } from "@/lib/content";
import { TopoCanvas } from "@/components/site/topo-canvas";

const SMALL_WORDS = new Set(["of", "the", "and", "for"]);
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => !SMALL_WORDS.has(w.toLowerCase()))
    .map((w) => w[0])
    .join("")
    .toUpperCase();

export function StatusPill({ p, large = false }: { p: ProgrammeView; large?: boolean }) {
  // Programmes joined through a community link (YMTS on Telegram) are always open to join.
  const live = p.registrationOpen || Boolean(JOIN_LINKS[p.slug]);
  return (
    <span className={`status${live ? "" : " closed"}`} style={large ? undefined : { height: 32 }}>
      <span className="dot" />
      {p.registrationOpen ? "Registration open" : p.registrationNote}
    </span>
  );
}

export function ProgrammeCard({ p, seed }: { p: ProgrammeView; seed: number }) {
  return (
    <article className="program">
      <div className="program-art">
        <TopoCanvas variant="amber" seed={seed} />
        <div className="big" aria-hidden="true">{initials(p.name)}</div>
      </div>
      <div className="program-body">
        <div className="program-top">
          <StatusPill p={p} />
        </div>
        <h3>{p.name}</h3>
        <p>
          <strong style={{ color: "var(--fg)", fontWeight: 500 }}>{p.tagline}</strong> {p.summary}
        </p>
        <ul className="chips">
          <li>{p.duration}</li>
          <li>{p.schedule}</li>
          <li>{p.format}</li>
        </ul>
        <span className="program-link">
          Learn more <span className="ico" aria-hidden="true">arrow_forward</span>
        </span>
      </div>
      <Link className="cover" href={`/programmes/${p.slug}`} aria-label={`${p.name}: learn more`} />
    </article>
  );
}

/** Header for inner pages: live topographic map, breadcrumb, two-line title, subtext. */
export function PageHero({
  crumb,
  title,
  accent,
  sub,
  seed,
  compact = false,
  children,
}: {
  crumb?: { href: string; label: string };
  title: string;
  accent: string;
  sub?: string;
  seed: number;
  compact?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <section className={`hero page-hero${compact ? " page-hero-compact" : ""}`} data-hero>
      <TopoCanvas variant="hero" seed={seed} className="hero-map" />
      <div className="wrap">
        <div className="hero-inner">
          {crumb ? (
            <div className="crumbs" data-hero-fade>
              <Link href={crumb.href}>{crumb.label}</Link>
              <span>/</span>
              <span>
                {title} {accent}
              </span>
            </div>
          ) : null}
          <h1>
            {title}
            <br />
            <span className="accent">{accent}</span>
          </h1>
          {sub && (
            <p className="hero-sub" data-hero-fade>
              {sub}
            </p>
          )}
          {children}
        </div>
      </div>
    </section>
  );
}

type CtaAction = { href: string; label: string; primary?: boolean; external?: boolean };

export function CtaBand({ title, body, actions }: { title: string; body: string; actions: CtaAction[] }) {
  return (
    <section className="cta">
      <div className="wrap">
        <div className="cta-box" data-cta>
          <div className="bg-word" aria-hidden="true">SOMMA</div>
          <h2>{title}</h2>
          <p>{body}</p>
          <div className="cta-actions">
            {actions.map((a) =>
              a.external ? (
                <a key={a.href + a.label} className={`btn btn-lg ${a.primary ? "btn-dark" : "btn-outline-dark"}`} href={a.href} target="_blank" rel="noopener noreferrer" data-magnetic={a.primary ? "" : undefined}>
                  {a.label}
                  <span className="ico" aria-hidden="true">north_east</span>
                </a>
              ) : (
                <Link key={a.href + a.label} className={`btn btn-lg ${a.primary ? "btn-dark" : "btn-outline-dark"}`} href={a.href} data-magnetic={a.primary ? "" : undefined}>
                  {a.label}
                  {a.primary && <span className="ico" aria-hidden="true">arrow_forward</span>}
                </Link>
              ),
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Marquee({ words }: { words: string[] }) {
  const row = (
    <span>
      {words.map((w, i) => (
        <Fragment key={w}>
          {i % 2 ? <i className="o">{w}</i> : w}
          <em>✦</em>
        </Fragment>
      ))}
    </span>
  );
  return (
    <div className="marquee" data-marquee aria-hidden="true">
      <div className="marquee-track">
        {row}
        {row}
      </div>
    </div>
  );
}

/** Accordion of questions; answers may end with one link (external links open in a new tab). */
export function FaqList({ items }: { items: FaqItem[] }) {
  return (
    <div className="faq" data-stagger>
      {items.map((item) => (
        <details key={item.q}>
          <summary>
            <span>{item.q}</span>
            <i aria-hidden="true" />
          </summary>
          <div className="faq-a">
            <p>{item.a}</p>
            {item.link &&
              (item.link.href.startsWith("http") ? (
                <p>
                  <a className="program-link" href={item.link.href} target="_blank" rel="noopener noreferrer">
                    {item.link.label} <span className="ico" aria-hidden="true">north_east</span>
                  </a>
                </p>
              ) : (
                <p>
                  <Link className="program-link" href={item.link.href}>
                    {item.link.label} <span className="ico" aria-hidden="true">arrow_forward</span>
                  </Link>
                </p>
              ))}
          </div>
        </details>
      ))}
    </div>
  );
}
