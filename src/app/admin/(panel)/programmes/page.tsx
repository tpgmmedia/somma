import { ProgrammeForm } from "@/components/admin/programme-form";
import { PageTitle } from "@/components/admin/ui";
import { adminOrNull } from "@/lib/admin";
import { db } from "@/lib/db";

export const metadata = { title: "Programmes" };

export default async function AdminProgrammesPage() {
  if (!(await adminOrNull())) return null;
  const programmes = await db.programme.findMany({ orderBy: { sortOrder: "asc" } });

  return (
    <>
      <PageTitle
        title="Programmes"
        sub="Open or close registration and update the details shown on the public site. Changes go live as soon as you save."
      />
      {programmes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-2 p-10 text-center text-muted">
          No programmes in the database yet. Run <span className="font-mono text-fg">npm run db:seed</span> to add the Basic Ministry School, the School of
          Apologetics and the Young Ministers Training School.
        </div>
      ) : (
        <div className="grid gap-6">
          {programmes.map((p) => (
            <ProgrammeForm key={p.id} p={p} />
          ))}
        </div>
      )}
    </>
  );
}
