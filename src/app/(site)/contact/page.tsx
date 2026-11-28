import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/site/blocks";
import { ContactForm } from "@/components/site/contact-form";
import { SITE } from "@/lib/content";
import { contactFormFields } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Contact",
  description: "Send a message to the Special Ops Ministry and Missions Academy.",
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ContactPage({ searchParams }: Props) {
  const sp = await searchParams;
  const topic = typeof sp.topic === "string" ? sp.topic : undefined;

  return (
    <>
      <PageHero crumb={{ href: "/", label: "Home" }} title="Talk to" accent="the Academy" sub="Questions about a programme, registration or partnership? Send us a message." seed={95} compact />

      <section className="section" style={{ paddingTop: 32 }}>
        <div className="wrap register-grid">
          <aside className="register-aside" aria-label="Before you write">
            <div className="prog-pill">
              <span className="ico" style={{ color: "var(--accent)", fontSize: 28 }} aria-hidden="true">mail</span>
              <b>We read every message</b>
              <span>The SOMMA team replies by email. You can also write to us directly:</span>
              <span>
                General enquiries: <a href={`mailto:${SITE.email}`} style={{ color: "var(--fg)", textDecoration: "underline" }}>{SITE.email}</a>
              </span>
              <span>
                Registration and payments: <a href={`mailto:${SITE.admissionsEmail}`} style={{ color: "var(--fg)", textDecoration: "underline" }}>{SITE.admissionsEmail}</a>
              </span>
            </div>
            <div className="prog-pill">
              <b>Ready to join?</b>
              <span>Choose a school and secure your place. YMTS is free to join on Telegram.</span>
              <Link href="/register" className="program-link" style={{ fontSize: 15 }}>
                Register <span className="ico" aria-hidden="true">arrow_forward</span>
              </Link>
            </div>
            <div className="prog-pill">
              <b>Common questions</b>
              <span>Format, registration dates and what is expected of participants.</span>
              <Link href="/faq" className="program-link" style={{ fontSize: 15 }}>
                Read the FAQ <span className="ico" aria-hidden="true">arrow_forward</span>
              </Link>
            </div>
          </aside>
          <ContactForm defaultSubject={topic} fields={await contactFormFields()} />
        </div>
      </section>
    </>
  );
}
