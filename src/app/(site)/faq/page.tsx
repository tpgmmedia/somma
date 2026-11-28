import type { Metadata } from "next";
import { CtaBand, PageHero } from "@/components/site/blocks";
import { FAQ_STATIC } from "@/lib/content";
import { getProgrammes } from "@/lib/programmes";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Answers to common questions about SOMMA programmes, registration and what is expected of participants.",
};

export default async function FaqPage() {
  const programmes = await getProgrammes();
  // Programme facts come from the database so they always match /admin.
  const live = programmes.map((p) => ({
    q: `When can I register for the ${p.name}?`,
    a: p.registrationOpen
      ? `Registration is open now. The ${p.name} runs ${p.format.toLowerCase()} for ${p.duration.toLowerCase()} (${p.schedule.toLowerCase()}).`
      : `${p.registrationNote}. The ${p.name} runs ${p.format.toLowerCase()} for ${p.duration.toLowerCase()} (${p.schedule.toLowerCase()}).`,
  }));
  const items = [FAQ_STATIC[0], ...live, ...FAQ_STATIC.slice(1)];

  return (
    <>
      <PageHero crumb={{ href: "/", label: "Home" }} title="Questions," accent="answered" sub="What to know before you register." seed={88} compact />

      <section className="section" style={{ paddingTop: 32 }}>
        <div className="wrap">
          <div className="faq" data-stagger>
            {items.map((item) => (
              <details key={item.q}>
                <summary>
                  <span>{item.q}</span>
                  <i aria-hidden="true" />
                </summary>
                <div className="faq-a">
                  <p>{item.a}</p>
                </div>
              </details>
            ))}
          </div>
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
