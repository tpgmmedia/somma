"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { TIMEZONES, parseSpeakers, slugify, zonedLocalToUtc, type Speaker } from "@/lib/events";
import { checkFields } from "@/lib/form-fields";
import { CURRENCIES } from "@/lib/money";
import { storageEnabled, uploadImage } from "@/lib/storage";

export type EventFormState = { ok: boolean; message: string } | null;

const schema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(3, "Give the event a title.").max(120),
  slug: z.string().trim().max(80).optional(),
  tagline: z.string().trim().max(200).default(""),
  description: z.string().trim().max(8000).default(""),
  starts: z.string().min(1, "Choose when the event starts."),
  ends: z.string().optional(),
  timezone: z.enum(TIMEZONES),
  location: z.string().trim().min(2, "Say where it happens, e.g. Online or a venue address.").max(200),
  joinDetails: z.string().trim().max(2000).optional(),
  fee: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, "Enter the fee as a number, e.g. 5000 (use 0 for free).")
    .transform((v) => Math.round(Number(v) * 100)),
  currency: z.enum(CURRENCIES),
  capacity: z
    .string()
    .trim()
    .regex(/^\d*$/, "Seats must be a whole number.")
    .transform((v) => (v ? Number(v) : null)),
  registrationOpen: z.boolean(),
  published: z.boolean(),
  coverUrl: z.string().trim().max(500).optional(),
  removeCover: z.boolean(),
});

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" && v.trim() !== "" ? v : undefined;
};

async function uniqueSlug(base: string, id?: string) {
  let slug = base, n = 2;
  while (true) {
    const hit = await db.event.findUnique({ where: { slug }, select: { id: true } });
    if (!hit || hit.id === id) return slug;
    slug = `${base}-${n++}`;
  }
}

export async function saveEvent(_prev: EventFormState, fd: FormData): Promise<EventFormState> {
  await requireAdmin();
  const parsed = schema.safeParse({
    id: str(fd, "id"),
    title: fd.get("title"),
    slug: str(fd, "slug"),
    tagline: fd.get("tagline") ?? "",
    description: fd.get("description") ?? "",
    starts: fd.get("starts"),
    ends: str(fd, "ends"),
    timezone: fd.get("timezone"),
    location: fd.get("location"),
    joinDetails: str(fd, "joinDetails"),
    fee: String(fd.get("fee") ?? "0").replace(/,/g, "") || "0",
    currency: fd.get("currency"),
    capacity: String(fd.get("capacity") ?? ""),
    registrationOpen: fd.get("registrationOpen") === "on",
    published: fd.get("published") === "on",
    coverUrl: str(fd, "coverUrl"),
    removeCover: fd.get("removeCover") === "on",
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check the fields." };
  const d = parsed.data;

  const startsAt = zonedLocalToUtc(d.starts, d.timezone);
  const endsAt = d.ends ? zonedLocalToUtc(d.ends, d.timezone) : null;
  if (!startsAt) return { ok: false, message: "The start date is not valid." };
  if (endsAt && endsAt <= startsAt) return { ok: false, message: "The end must be after the start." };
  if (d.capacity !== null && d.capacity < 1) return { ok: false, message: "Seats must be at least 1, or leave it empty for no limit." };
  if (d.coverUrl && !/^https:\/\//.test(d.coverUrl)) return { ok: false, message: "The image link must start with https://" };
  const extra = checkFields(fd.get("formFields") ?? "[]");
  if (extra.error) return { ok: false, message: extra.error };

  const existing = d.id ? await db.event.findUnique({ where: { id: d.id } }) : null;
  if (d.id && !existing) return { ok: false, message: "This event no longer exists." };
  const slug = await uniqueSlug(slugify(d.slug || d.title), d.id);

  let coverImage = d.removeCover ? null : (d.coverUrl ?? existing?.coverImage ?? null);
  const file = fd.get("cover");
  if (file instanceof File && file.size > 0) {
    if (!storageEnabled()) return { ok: false, message: "Image uploads need Neon storage settings in .env.local. Paste an image link instead." };
    try {
      coverImage = await uploadImage(file, `events/${slug}`);
    } catch (err) {
      return { ok: false, message: err instanceof Error ? err.message : "The image could not be uploaded." };
    }
  }

  // Speakers: one row per person (name, role, optional photo upload).
  const count = Math.min(Number(fd.get("speaker_count") ?? 0) || 0, 20);
  const speakers: Speaker[] = [];
  for (let i = 0; i < count; i++) {
    const name = str(fd, `speaker_name_${i}`)?.trim().slice(0, 80);
    if (!name) continue;
    const role = (str(fd, `speaker_role_${i}`) ?? "").trim().slice(0, 120);
    let photo = fd.get(`speaker_remove_${i}`) === "on" ? null : (str(fd, `speaker_photo_${i}`) ?? null);
    const pic = fd.get(`speaker_file_${i}`);
    if (pic instanceof File && pic.size > 0) {
      if (!storageEnabled()) return { ok: false, message: "Photo uploads need Neon storage settings." };
      try {
        photo = await uploadImage(pic, `events/${slug}`);
      } catch (err) {
        return { ok: false, message: `${name}'s photo: ${err instanceof Error ? err.message : "could not be uploaded."}` };
      }
    }
    speakers.push({ name, role, photo });
  }

  const data = {
    title: d.title,
    slug,
    tagline: d.tagline,
    description: d.description,
    startsAt,
    endsAt,
    timezone: d.timezone,
    location: d.location,
    joinDetails: d.joinDetails ?? null,
    coverImage,
    feeKobo: d.fee,
    currency: d.currency,
    capacity: d.capacity,
    registrationOpen: d.registrationOpen,
    published: d.published,
    speakers: parseSpeakers(speakers),
    formFields: extra.fields,
  };

  const saved = existing ? await db.event.update({ where: { id: existing.id }, data }) : await db.event.create({ data });
  revalidatePath("/events");
  revalidatePath(`/events/${saved.slug}`);
  revalidatePath("/admin", "layout");
  if (!existing) redirect(`/admin/events/${saved.id}?created=1`);
  return { ok: true, message: saved.published ? "Saved. The event page is live." : "Saved as a draft. Publish it when you are ready." };
}

export async function setEventPublished(fd: FormData) {
  await requireAdmin();
  const id = z.string().min(1).parse(fd.get("id"));
  const published = fd.get("published") === "true";
  const e = await db.event.update({ where: { id }, data: { published } });
  revalidatePath("/events");
  revalidatePath(`/events/${e.slug}`);
  revalidatePath("/admin", "layout");
}

export async function deleteEvent(fd: FormData) {
  await requireAdmin();
  const id = z.string().min(1).parse(fd.get("id"));
  const count = await db.eventRegistration.count({ where: { eventId: id } });
  if (count > 0) return; // events with attendees are unpublished, never deleted
  await db.event.delete({ where: { id } });
  revalidatePath("/events");
  revalidatePath("/admin", "layout");
  redirect("/admin/events");
}

export async function setAttendeeStatus(fd: FormData) {
  await requireAdmin();
  const id = z.string().min(1).parse(fd.get("id"));
  const status = z.enum(["CONFIRMED", "CANCELLED"]).parse(fd.get("status"));
  await db.eventRegistration.update({ where: { id }, data: { status } });
  revalidatePath("/admin", "layout");
}
