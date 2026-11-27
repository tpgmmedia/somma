"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { REGISTRATION_STATUSES } from "@/lib/content";
import { db } from "@/lib/db";

export async function updateRegistrationStatus(formData: FormData) {
  await requireAdmin();
  const id = z.string().min(1).parse(formData.get("id"));
  const status = z.enum(REGISTRATION_STATUSES).parse(formData.get("status"));
  await db.registration.update({ where: { id }, data: { status } });
  revalidatePath("/admin", "layout");
}

export type ProgrammeFormState = { ok: boolean; message: string } | null;

const programmeSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2, "Name is too short.").max(80),
  tagline: z.string().trim().min(2, "Add a short tagline.").max(140),
  summary: z.string().trim().min(10, "Add a one or two sentence summary.").max(600),
  format: z.string().trim().min(2).max(60),
  duration: z.string().trim().min(2).max(60),
  schedule: z.string().trim().min(2).max(80),
  registrationNote: z.string().trim().min(2, "Say when registration opens.").max(140),
  registrationOpen: z.boolean(),
});

export async function updateProgramme(_prev: ProgrammeFormState, formData: FormData): Promise<ProgrammeFormState> {
  await requireAdmin();
  const parsed = programmeSchema.safeParse({
    id: formData.get("id"),
    name: formData.get("name"),
    tagline: formData.get("tagline"),
    summary: formData.get("summary"),
    format: formData.get("format"),
    duration: formData.get("duration"),
    schedule: formData.get("schedule"),
    registrationNote: formData.get("registrationNote"),
    registrationOpen: formData.get("registrationOpen") === "on",
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check the fields." };

  const { id, ...data } = parsed.data;
  await db.programme.update({ where: { id }, data });
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved. The public site now shows these details." };
}
