import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CtaBand, StatusPill } from "@/components/site/blocks";
import { TopoCanvas } from "@/components/site/topo-canvas";
import { isBuiltInProgramme } from "@/lib/content";
import { formatMoney } from "@/lib/money";
import { findPublishedProgramme } from "@/lib/programmes";
import { mediaUrl } from "@/lib/storage";

// Programmes created in the admin. The three original programmes have their own pages.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = isBuiltInProgramme(slug) ? null : await findPublishedProgramme(slug);
  if (!p) return { title: "Programme not found" };
  return { title: p.name, description: p.summary };
}

export default async function ProgrammePage({ params }: Props) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,80}$/.test(slug) || isBuiltInProgramme(slug)) notFound();
  const p = await findPublishedProgramme(slug);
  if (!p) notFound();

  const registerHref = `/register?programme=${p.slug}`;
  const words = p.name.trim().split(/\s+/);
  const accent = words.length > 1 ? words.pop()! : "";
  const cover = mediaUrl(p.coverImage);
  const paragraphs = (p.description || p.summary).split(/\n{2,}/).map((t) => t.trim()).filter(Boolean);

  return (
    <>
      <section className="hero page-hero" data-hero>
        <TopoCanvas variant="hero" seed={p.slug.length * 7 + 3} className="hero-map" />
        <div className="wrap">
          <div className="hero-inner">
            <div className="crumbs" data-hero-fade>
              <Link href="/programmes">Programmes</Link>
              <span>/</span>
              <span>{p.name}</span>
            </div>
            <h1>
              {words.join(" ")}
              {accent && (
                <>
                  <br />
                  <span className="accent">{accent}</span>
                </>
              )}
            </h1>
            <p className="hero-sub" data-hero-fade>{p.summary}</p>
            <div className="hero-actions" data-hero-fade style={{ marginBottom: 48 }}>
              {p.registrationOpen ? (
                <Link className="btn btn-primary btn-lg" href={registerHref} data-magnetic>
                  Register <span className="ico" aria-hidden="true">arrow_forward</span>
                </Link>
              ) : (
                <StatusPill p={p} large />
              )}
            </div>
          </div>
          <dl className="facts" data-hero-fade>
            <div className="fact">
              <dt>Duration</dt>
              <dd>
                {p.duration}
                <small>{p.schedule}</small>
              </dd>
            </div>
            <div className="fact">
              <dt>Format</dt>
              <dd>
                {p.format}
                <small>Details are shared with registered participants</small>
              </dd>
            </div>
            <div className="fact">
              <dt>{p.feeKobo > 0 ? "Registration fee" : "Fee"}</dt>
              <dd>
                {p.feeKobo > 0 ? formatMoney(p.feeKobo, p.currency) : "Free"}
                <small>{p.feeKobo > 0 ? "Paid online when you register" : "No payment needed"}</small>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="two-col">
            <div className="grid" style={{ gap: 32, alignContent: "start" }}>
              <h2 className="h2" data-lines>
                {p.tagline}
              </h2>
              {cover && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cover} alt={`${p.name} flyer`} className="programme-cover" data-fade loading="lazy" />
              )}
            </div>
            <div className="stack-text" data-stagger>
              {paragraphs.map((t, i) =>
                i === 0 ? (
                  <p key={i}>
                    <strong>{t}</strong>
                  </p>
                ) : (
                  <p key={i} style={{ whiteSpace: "pre-line" }}>{t}</p>
                ),
              )}
            </div>
          </div>
        </div>
      </section>

      <CtaBand
        title={p.registrationOpen ? `Join the ${p.name}.` : p.tagline}
        body={p.registrationOpen ? `${p.schedule}, ${p.format.toLowerCase()}.${p.feeKobo > 0 ? ` Registration fee ${formatMoney(p.feeKobo, p.currency)}.` : ""}` : `${p.registrationNote}.`}
        actions={
          p.registrationOpen
            ? [
                { href: registerHref, label: "Register", primary: true },
                { href: "/programmes", label: "Other programmes" },
              ]
            : [{ href: "/programmes", label: "Other programmes", primary: true }]
        }
      />
    </>
  );
}
