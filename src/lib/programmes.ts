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
});

/** Programmes for the public site. Falls back to the brief's defaults so the site never breaks. */
export async function getProgrammes(): Promise<ProgrammeView[]> {
  try {
    const rows = await db.programme.findMany({ orderBy: { sortOrder: "asc" } });
    if (rows.length) return rows.map(toView);
  } catch (err) {
    console.error("[programmes] database unavailable, using defaults", err);
  }
  return DEFAULT_PROGRAMMES;
}

export async function getProgramme(slug: string): Promise<ProgrammeView> {
  const all = await getProgrammes();
  return all.find((p) => p.slug === slug) ?? DEFAULT_PROGRAMMES.find((p) => p.slug === slug)!;
}
