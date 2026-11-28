"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { MESSAGE_STATUSES, REGISTRATION_STATUSES } from "@/lib/content";
import { CURRENCIES } from "@/lib/money";
import { db } from "@/lib/db";
import { checkFields } from "@/lib/form-fields";
import { FORMS, writeSetting } from "@/lib/settings";
import { redirect } from "next/navigation";
import { isBuiltInProgramme } from "@/lib/content";
import { slugify } from "@/lib/events";
import type { FormField } from "@/lib/form-fields";
import { storageEnabled, uploadImage } from "@/lib/storage";

export async function updateRegistrationStatus(formData: FormData) {
  await requireAdmin();
  const id = z.string().min(1).parse(formData.get("id"));
  const status = z.enum(REGISTRATION_STATUSES).parse(formData.get("status"));
  await db.registration.update({ where: { id }, data: { status } });
  revalidatePath("/admin", "layout");
}

export type ProgrammeFormState = { ok: boolean; message: string } | null;

const programmeSchema = z.object({
  name: z.string().trim().min(2, "Name is too short.").max(80, "Keep the name under 80 characters."),
  tagline: z.string().trim().min(2, "Add a short tagline.").max(140),
  summary: z.string().trim().min(10, "Add a one or two sentence summary.").max(600),
  format: z.string().trim().min(2, "Say how it runs, e.g. Online.").max(60),
  duration: z.string().trim().min(2, "Say how long it runs, e.g. Six weeks.").max(60),
  schedule: z.string().trim().min(2, "Say when it runs, e.g. March to April.").max(80),
  registrationNote: z.string().trim().min(2, "Say when registration opens.").max(140),
  registrationOpen: z.boolean(),
  published: z.boolean(),
  description: z.string().trim().max(8000, "Keep the description under 8,000 characters."),
  fee: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, "Enter the fee as a number, e.g. 5000 (use 0 for free).")
    .transform((v) => Math.round(Number(v) * 100)),
  currency: z.enum(CURRENCIES),
  coverUrl: z.string().trim().max(500).optional(),
  removeCover: z.boolean(),
});

type ProgrammeInput = z.infer<typeof programmeSchema> & { formFields: FormField[] };

function readProgramme(fd: FormData): { data: ProgrammeInput } | { error: string } {
  const text = (k: string) => {
    const v = fd.get(k);
    return typeof v === "string" ? v : "";
  };
  const parsed = programmeSchema.safeParse({
    name: text("name"),
    tagline: text("tagline"),
    summary: text("summary"),
    format: text("format"),
    duration: text("duration"),
    schedule: text("schedule"),
    registrationNote: text("registrationNote"),
    registrationOpen: fd.get("registrationOpen") === "on",
    published: fd.get("published") === "on",
    description: text("description").replace(/\r\n/g, "\n"),
    fee: text("fee").replace(/,/g, "") || "0",
    currency: text("currency"),
    coverUrl: text("coverUrl").trim() || undefined,
    removeCover: fd.get("removeCover") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the fields." };
  if (parsed.data.coverUrl && !/^https:\/\//.test(parsed.data.coverUrl)) return { error: "The image link must start with https://" };
  const extra = checkFields(fd.get("formFields") ?? "[]");
  if (extra.error) return { error: extra.error };
  return { data: { ...parsed.data, formFields: extra.fields } };
}

/** Uploaded file, pasted link, removal, or the image already saved. */
async function coverFor(fd: FormData, d: ProgrammeInput, slug: string, current: string | null): Promise<{ cover: string | null } | { error: string }> {
  let cover = d.removeCover ? null : (d.coverUrl ?? current);
  const file = fd.get("cover");
  if (file instanceof File && file.size > 0) {
    if (!storageEnabled()) return { error: "Image uploads need Neon storage settings. Paste an image link instead." };
    try {
      cover = await uploadImage(file, `programmes/${slug}`);
    } catch (err) {
      return { error: err instanceof Error ? err.message : "The image could not be uploaded." };
    }
  }
  return { cover };
}

const programmeData = (d: ProgrammeInput) => ({
  name: d.name,
  tagline: d.tagline,
  summary: d.summary,
  format: d.format,
  duration: d.duration,
  schedule: d.schedule,
  registrationNote: d.registrationNote,
  registrationOpen: d.registrationOpen,
  published: d.published,
  feeKobo: d.fee,
  currency: d.currency,
  formFields: d.formFields,
});

export async function updateProgramme(_prev: ProgrammeFormState, formData: FormData): Promise<ProgrammeFormState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const existing = id ? await db.programme.findUnique({ where: { id } }) : null;
  if (!existing) return { ok: false, message: "This programme no longer exists. Reload the page." };
  const read = readProgramme(formData);
  if ("error" in read) return { ok: false, message: read.error };
  const d = read.data;

  // The three original programmes have hand-built pages, so the page text and image only apply to new ones.
  const extra: { description?: string; coverImage?: string | null } = {};
  if (!isBuiltInProgramme(existing.slug)) {
    const c = await coverFor(formData, d, existing.slug, existing.coverImage);
    if ("error" in c) return { ok: false, message: c.error };
    extra.description = d.description;
    extra.coverImage = c.cover;
  }
  await db.programme.update({ where: { id }, data: { ...programmeData(d), ...extra } });
  revalidatePath("/", "layout");
  return { ok: true, message: d.published ? "Saved. The public site now shows these details." : "Saved. This programme is hidden from the public site." };
}

export async function createProgramme(_prev: ProgrammeFormState, formData: FormData): Promise<ProgrammeFormState> {
  await requireAdmin();
  const read = readProgramme(formData);
  if ("error" in read) return { ok: false, message: read.error };
  const d = read.data;

  const base = slugify(String(formData.get("slug") ?? "").trim() || d.name);
  if (!base) return { ok: false, message: "Give the programme a name with letters or numbers." };
  let slug = base;
  for (let n = 2; isBuiltInProgramme(slug) || (await db.programme.findUnique({ where: { slug }, select: { id: true } })); n++) slug = `${base}-${n}`;

  const c = await coverFor(formData, d, slug, null);
  if ("error" in c) return { ok: false, message: c.error };
  const last = await db.programme.findFirst({ orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
  await db.programme.create({
    data: { ...programmeData(d), slug, description: d.description, coverImage: c.cover, sortOrder: (last?.sortOrder ?? 0) + 1 },
  });
  revalidatePath("/", "layout");
  redirect(`/admin/programmes?created=${slug}#${slug}`);
}

/** Deletes a programme created in the admin, only while nobody has registered for it. */
export async function deleteProgramme(formData: FormData) {
  await requireAdmin();
  const id = z.string().min(1).parse(formData.get("id"));
  if (formData.get("confirm") !== "on") return;
  const p = await db.programme.findUnique({ where: { id }, include: { _count: { select: { registrations: true } } } });
  if (!p || isBuiltInProgramme(p.slug) || p._count.registrations > 0) return;
  await db.programme.delete({ where: { id } });
  await db.emailTemplate.deleteMany({ where: { key: `programme:${p.slug}` } });
  revalidatePath("/", "layout");
  redirect("/admin/programmes");
}

export async function updateMessageStatus(formData: FormData) {
  await requireAdmin();
  const id = z.string().min(1).parse(formData.get("id"));
  const status = z.enum(MESSAGE_STATUSES).parse(formData.get("status"));
  await db.contactMessage.update({ where: { id }, data: { status } });
  revalidatePath("/admin", "layout");
}

export type FieldsFormState = { ok: boolean; message: string } | null;

/** Extra questions on the public contact form. */
export async function saveContactFields(_prev: FieldsFormState, formData: FormData): Promise<FieldsFormState> {
  const me = await requireAdmin();
  const extra = checkFields(formData.get("formFields") ?? "[]");
  if (extra.error) return { ok: false, message: extra.error };
  await writeSetting(FORMS.contact, JSON.stringify(extra.fields), me.email);
  revalidatePath("/contact");
  revalidatePath("/admin/messages");
  return { ok: true, message: extra.fields.length ? "Saved. The contact form now asks these questions." : "Saved. The contact form asks only the standard questions." };
}
