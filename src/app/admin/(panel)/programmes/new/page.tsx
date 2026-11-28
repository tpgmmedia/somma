import Link from "next/link";
import { ProgrammeForm } from "@/components/admin/programme-form";
import { PageTitle } from "@/components/admin/ui";
import { adminOrNull } from "@/lib/admin";
import { storageEnabled } from "@/lib/storage";

export const metadata = { title: "New programme" };

export default async function NewProgrammePage() {
  if (!(await adminOrNull())) return null;
  return (
    <>
      <Link href="/admin/programmes" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
        ← All programmes
      </Link>
      <PageTitle title="New programme" sub="It gets its own page, appears on the home and Programmes pages, the menu and the registration form. Untick “Show on website” to prepare it privately first." />
      <ProgrammeForm
        storage={storageEnabled()}
        p={{
          slug: "",
          name: "",
          tagline: "",
          summary: "",
          format: "Online",
          duration: "",
          schedule: "",
          registrationOpen: false,
          registrationNote: "Registration opens soon",
          feeKobo: 0,
          currency: "NGN",
          formFields: [],
          description: "",
          coverUrl: null,
          published: false,
        }}
      />
    </>
  );
}
