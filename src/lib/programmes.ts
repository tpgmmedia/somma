import { db } from "@/lib/db";
import { DEFAULT_PROGRAMMES, type ProgrammeView } from "@/lib/content";
import { parseFields } from "@/lib/form-fields";

type Row = Awaited<ReturnType<typeof db.programme.findMany>>[number];

const toView = (p: Row): ProgrammeView => ({
  slug: p.slug,
  name: p.name,
  tagline: p.tagline,
  summary: p.summary,
  format: p.format,
  duration: p.duration,
  schedule: p.schedule,
  registrationOpen: p.registrationOpen,
  registrationNote: p.registrationNote,
  feeKobo: p.feeKobo,
  currency: p.currency,
  sortOrder: p.sortOrder,
  formFields: parseFields(p.formFields),
  description: p.description,
  coverImage: p.coverImage,
  published: p.published,
});

/** Every programme, shown or hidden. Falls back to the brief's defaults if the database is empty or unreachable. */
export async function getAllProgrammes(): Promise<ProgrammeView[]> {
  try {
    const rows = await db.programme.findMany({ orderBy: { sortOrder: "asc" } });
    if (rows.length) return rows.map(toView);
  } catch (err) {
    console.error("[programmes] database unavailable, using defaults", err);
  }
  return DEFAULT_PROGRAMMES;
}

/** Programmes shown on the public site. */
export async function getProgrammes(): Promise<ProgrammeView[]> {
  return (await getAllProgrammes()).filter((p) => p.published !== false);
}

/** One programme by slug, shown or hidden (pages decide what to do with hidden ones). */
export async function getProgramme(slug: string): Promise<ProgrammeView> {
  const all = await getAllProgrammes();
  return all.find((p) => p.slug === slug) ?? DEFAULT_PROGRAMMES.find((p) => p.slug === slug)!;
}

/** A programme created in the admin, for the shared page; null when missing or hidden. */
export async function findPublishedProgramme(slug: string): Promise<ProgrammeView | null> {
  const p = (await getAllProgrammes()).find((x) => x.slug === slug);
  return p && p.published !== false ? p : null;
}
