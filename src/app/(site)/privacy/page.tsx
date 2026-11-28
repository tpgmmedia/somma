import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/site/blocks";
import { SITE } from "@/lib/content";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How the Special Ops Ministry and Missions Academy uses the details you share on this website.",
};

// Plain-language notice describing what this site actually does. Review it
// with the academy's leadership before launch.
export default function PrivacyPage() {
  return (
    <>
      <PageHero crumb={{ href: "/", label: "Home" }} title="Privacy" accent="notice" sub="What we collect through this website, and why." seed={102} compact />

      <section className="section" style={{ paddingTop: 32 }}>
        <div className="wrap">
          <article className="prose" data-fade>
            <h2>What we collect</h2>
            <p>
              When you <Link href="/register">register</Link> for a programme we collect your name, email address, and, if you choose to give them, your phone
              number, country, church or ministry, and why you want to join. When you <Link href="/contact">send a message</Link> we collect your name, email
              address, optional phone number, the topic and your message.
            </p>
            <h2>Why we collect it</h2>
            <p>
              We use these details only to manage your registration, contact you about the programme you chose, and reply to your messages. We do not sell your
              details or use them for advertising.
            </p>
            <h2>Where it is kept</h2>
            <p>
              Your details are stored in a secured database used by the {SITE.name}. Only academy staff who sign in to the admin area can see them.
            </p>
            <h2>Cookies</h2>
            <p>
              The public website does not set advertising or tracking cookies. Your browser may remember small settings, such as whether you have already seen
              the opening animation during a visit. Staff sign-in uses cookies to keep staff signed in.
            </p>
            <h2>Your choices</h2>
            <p>
              You can ask us to show you, correct or delete the details you have given us. <Link href="/contact?topic=Something%20else">Send us a message</Link>{" "}
              or email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> and we will respond.
            </p>
            <p className="mono" style={{ color: "var(--dim)" }}>Last updated {new Date().getFullYear()}</p>
          </article>
        </div>
      </section>
    </>
  );
}
