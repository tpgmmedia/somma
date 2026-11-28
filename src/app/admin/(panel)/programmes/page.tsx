import Link from "next/link";
import { ProgrammeForm } from "@/components/admin/programme-form";
import { PageTitle } from "@/components/admin/ui";
import { adminOrNull } from "@/lib/admin";
import { isBuiltInProgramme } from "@/lib/content";
import { db } from "@/lib/db";
import { mediaUrl, storageEnabled } from "@/lib/storage";

export const metadata = { title: "Programmes" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdminProgrammesPage({ searchParams }: Props) {
  if (!(await adminOrNull())) return null;
  const sp = await searchParams;
  const created = typeof sp.created === "string" ? sp.created : null;
  const programmes = await db.programme.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { registrations: true } } } });
  const storage = storageEnabled();

  return (
    <>
      <PageTitle title="Programmes" sub="Create programmes, open or close registration, and show or hide them on the public site. Changes go live as soon as you save.">
        <Link href="/admin/programmes/new" className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-2">
          <span className="ico" aria-hidden="true">add</span>
          New programme
        </Link>
      </PageTitle>
      {created && (
        <div role="status" className="mb-6 rounded-xl border border-ok/40 bg-ok/10 px-4 py-3 text-sm text-ok">
          Programme created. Its page is at{" "}
          <a href={`/programmes/${created}`} target="_blank" rel="noopener" className="underline">/programmes/{created}</a>.
        </div>
      )}
      {programmes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-2 p-10 text-center text-muted">
          No programmes yet. Use <strong className="text-fg">New programme</strong> to add one.
        </div>
      ) : (
        <div className="grid gap-6">
          {programmes.map((p) => (
            <ProgrammeForm
              key={p.id}
              builtIn={isBuiltInProgramme(p.slug)}
              storage={storage}
              registrations={p._count.registrations}
              p={{ ...p, coverUrl: mediaUrl(p.coverImage) }}
            />
          ))}
        </div>
      )}
    </>
  );
}
