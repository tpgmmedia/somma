import Link from "next/link";
import { EventForm } from "@/components/admin/event-form";
import { PageTitle } from "@/components/admin/ui";
import { adminOrNull } from "@/lib/admin";
import { TIMEZONES } from "@/lib/events";
import { storageEnabled } from "@/lib/storage";

export const metadata = { title: "New event" };

export default async function NewEventPage() {
  if (!(await adminOrNull())) return null;
  return (
    <>
      <Link href="/admin/events" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
        ← All events
      </Link>
      <PageTitle title="New event" sub="Fill in the details, add a flyer, and publish when you are ready. You can save it as a draft first." />
      <EventForm
        timezones={TIMEZONES}
        storage={storageEnabled()}
        v={{
          title: "",
          slug: "",
          tagline: "",
          description: "",
          starts: "",
          ends: "",
          timezone: "Africa/Lagos",
          location: "Online",
          joinDetails: "",
          fee: "0",
          currency: "NGN",
          capacity: "",
          registrationOpen: true,
          published: false,
          speakers: [],
          coverImage: null,
          formFields: [],
        }}
      />
    </>
  );
}
