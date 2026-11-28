import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand, FaqList, PageHero } from "@/components/site/blocks";
import { APOLOGETICS, FAQ_STATIC, JOIN_LINKS, type FaqItem } from "@/lib/content";
import { getProgrammes } from "@/lib/programmes";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Answers to common questions about SOMMA programmes, the School of Apologetics, registration and what is expected of participants.",
};

export default async function FaqPage() {
  const programmes = await getProgrammes();
  // Programme facts come from the database so they always match /admin.
  const live: FaqItem[] = programmes.map((p) => {
    const join = JOIN_LINKS[p.slug];
    if (join && !p.registrationOpen) {
      return {
        q: `How do I join the ${p.name}?`,
        a: `It is free and runs ${p.format.toLowerCase()} (${p.schedule.toLowerCase()}). Join the community on Telegram to take part.`,
        link: join,
      };
    }
    return {
      q: `When can I register for the ${p.name}?`,
      a: p.registrationOpen
        ? `Registration is open now. The ${p.name} runs ${p.format.toLowerCase()} for ${p.duration.toLowerCase()} (${p.schedule.toLowerCase()}).`
        : `${p.registrationNote}. The ${p.name} runs ${p.format.toLowerCase()} for ${p.duration.toLowerCase()} (${p.schedule.toLowerCase()}).`,
    };
  });
  const general = [FAQ_STATIC[0], ...live, ...FAQ_STATIC.slice(1)];

  return (
    <>
      <PageHero crumb={{ href: "/", label: "Home" }} title="Questions," accent="answered" sub="What to know before you register." seed={88} compact />

      <section className="section" style={{ paddingTop: 32 }}>
        <div className="wrap">
          <FaqList items={general} />
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }} id="school-of-apologetics">
        <div className="wrap">
          <div className="section-head" style={{ marginBottom: 40 }}>
            <h2 className="h2" data-lines>
              School of Apologetics
            </h2>
            <p className="lede" data-fade>
              Registration, payment, certificates and lectures.{" "}
              <Link href="/programmes/school-of-apologetics" style={{ textDecoration: "underline" }}>
                About the school
              </Link>
            </p>
          </div>
          <FaqList items={APOLOGETICS.faq} />
        </div>
      </section>

      <CtaBand
        title="Still have a question?"
        body="Send the SOMMA team a message and we will get back to you."
        actions={[
          { href: "/contact", label: "Contact us", primary: true },
          { href: "/register", label: "Register" },
        ]}
      />
    </>
  );
}
