import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand, PageHero, ProgrammeCard, StatusPill } from "@/components/site/blocks";
import { formatMoney } from "@/lib/money";
import { getProgrammes } from "@/lib/programmes";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Programmes",
  description: "Training in the Special Ops Ministry and Missions Academy: the Basic Ministry School, the School of Apologetics and the Young Ministers Training School. Every school runs online.",
};

export default async function ProgrammesPage() {
  const programmes = await getProgrammes();
  const rows: Array<{ label: string; get: (p: (typeof programmes)[number]) => React.ReactNode }> = [
    { label: "Duration", get: (p) => p.duration },
    { label: "Schedule", get: (p) => p.schedule },
    { label: "Format", get: (p) => p.format },
    { label: "Fee", get: (p) => (p.feeKobo > 0 ? formatMoney(p.feeKobo, p.currency) : "Free") },
    { label: "Registration", get: (p) => <StatusPill p={p} /> },
  ];

  return (
    <>
      <PageHero
        crumb={{ href: "/", label: "Home" }}
        title="Programmes in"
        accent="the Academy"
        sub="Every school runs online. Choose the training that fits your assignment."
        seed={19}
        compact
      />

      <section className="section" style={{ paddingTop: 32 }}>
        <div className="wrap">
          <div className="programs" data-programs>
            {programmes.map((p, i) => (
              <ProgrammeCard key={p.slug} p={p} seed={11 + i * 6} />
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <h2 className="h2" data-lines>
            Side by side
          </h2>
          <div className="compare-wrap" data-fade>
            <table className="compare">
              <thead>
                <tr>
                  <th scope="col"><span className="sr-only">Detail</span></th>
                  {programmes.map((p) => (
                    <th scope="col" key={p.slug}>
                      <Link href={`/programmes/${p.slug}`}>{p.name}</Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.label}>
                    <th scope="row">{r.label}</th>
                    {programmes.map((p) => (
                      <td key={p.slug}>{r.get(p)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <CtaBand
        title="Your calling deserves preparation."
        body="Secure your place in a school, join the free YMTS community, or ask us anything first."
        actions={[
          { href: "/register", label: "Register", primary: true },
          { href: "/faq", label: "Read the FAQ" },
        ]}
      />
    </>
  );
}
