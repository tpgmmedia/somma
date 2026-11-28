import type { Metadata } from "next";
import Link from "next/link";
import { StatusPill } from "@/components/site/blocks";
import { RegisterForm } from "@/components/site/register-form";
import { TopoCanvas } from "@/components/site/topo-canvas";
import { JOIN_LINKS } from "@/lib/content";
import { formatMoney } from "@/lib/money";
import { paymentsEnabled } from "@/lib/flutterwave";
import { getProgrammes } from "@/lib/programmes";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Register",
  description: "Register for a SOMMA programme and secure your place.",
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function RegisterPage({ searchParams }: Props) {
  const sp = await searchParams;
  const selected = typeof sp.programme === "string" ? sp.programme : undefined;
  const programmes = await getProgrammes();
  const open = programmes.filter((p) => p.registrationOpen);

  return (
    <>
      <section className="hero page-hero" data-hero style={{ minHeight: "auto" }}>
        <TopoCanvas variant="hero" seed={57} className="hero-map" />
        <div className="wrap" style={{ paddingTop: "calc(var(--nav) + 96px)" }}>
          <div className="hero-inner">
            <div className="eyebrow" data-hero-fade>Registration is compulsory</div>
            <h1>
              Secure your
              <br />
              <span className="accent">place</span>
            </h1>
            <p className="hero-sub" data-hero-fade>
              Choose a school, tell us a little about yourself, and the SOMMA team will follow up with next steps.
            </p>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 24 }}>
        <div className="wrap register-grid">
          <aside className="register-aside" aria-label="Programmes">
            {programmes.map((p) => (
              <div className="prog-pill" key={p.slug}>
                <StatusPill p={p} />
                <b>{p.name}</b>
                <span>
                  {p.duration} · {p.schedule} · {p.format}
                </span>
                <span>Fee: {p.feeKobo > 0 ? formatMoney(p.feeKobo, p.currency) : "Free"}</span>
                {JOIN_LINKS[p.slug] && !p.registrationOpen ? (
                  <a href={JOIN_LINKS[p.slug].href} target="_blank" rel="noopener noreferrer" className="program-link" style={{ fontSize: 15 }}>
                    {JOIN_LINKS[p.slug].label} <span className="ico" aria-hidden="true">north_east</span>
                  </a>
                ) : null}
                <Link href={`/programmes/${p.slug}`} className="program-link" style={{ fontSize: 15 }}>
                  About this school <span className="ico" aria-hidden="true">arrow_forward</span>
                </Link>
              </div>
            ))}
          </aside>

          {open.length ? (
            <RegisterForm
              programmes={open.map(({ slug, name, duration, format, feeKobo, currency, formFields }) => ({ slug, name, duration, format, feeKobo, currency, formFields: formFields ?? [] }))}
              selected={selected}
              paymentsEnabled={await paymentsEnabled()}
            />
          ) : (
            <div className="success" style={{ borderColor: "var(--line-2)", background: "var(--surface)" }}>
              <h2>Registration is closed</h2>
              <p>No programme is taking registrations right now. {programmes.map((p) => `${p.name}: ${p.registrationNote}.`).join(" ")}</p>
              <Link className="btn btn-ghost" href="/">Back to home</Link>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
