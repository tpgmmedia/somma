import type { Metadata } from "next";
import { CtaBand, PageHero } from "@/components/site/blocks";
import { EventCard } from "@/components/site/event-card";
import { getPublishedEvents } from "@/lib/events";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Events",
  description: "Upcoming trainings, conferences and gatherings from the Special Ops Ministry and Missions Academy.",
};

export default async function EventsPage() {
  const { upcoming, past } = await getPublishedEvents();

  return (
    <>
      <PageHero crumb={{ href: "/", label: "Home" }} title="Events and" accent="gatherings" sub="Trainings, conferences and gatherings from the academy." seed={133} compact />

      <section className="section" style={{ paddingTop: 32 }}>
        <div className="wrap">
          {upcoming.length ? (
            <div className="events-grid" data-programs>
              {upcoming.map((e) => (
                <EventCard key={e.id} e={e} />
              ))}
            </div>
          ) : (
            <div className="success" style={{ borderColor: "var(--line-2)", background: "var(--surface)" }}>
              <h2>No upcoming events yet</h2>
              <p>New events are announced here first. In the meantime, explore the academy&apos;s programmes.</p>
            </div>
          )}
        </div>
      </section>

      {past.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <h2 className="h2" data-lines>
              Past events
            </h2>
            <div className="events-grid compact" data-stagger style={{ marginTop: 40 }}>
              {past.slice(0, 9).map((e) => (
                <EventCard key={e.id} e={e} past />
              ))}
            </div>
          </div>
        </section>
      )}

      <CtaBand
        title="Your calling deserves preparation."
        body="Alongside events, the academy runs structured schools online, including the free monthly Young Ministers Training School."
        actions={[
          { href: "/programmes", label: "Explore programmes", primary: true },
          { href: "/contact", label: "Contact us" },
        ]}
      />
    </>
  );
}
