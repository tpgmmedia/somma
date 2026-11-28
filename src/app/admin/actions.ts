"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { MESSAGE_STATUSES, REGISTRATION_STATUSES } from "@/lib/content";
import { CURRENCIES } from "@/lib/money";
import { db } from "@/lib/db";
import { checkFields } from "@/lib/form-fields";
import { FORMS, writeSetting } from "@/lib/settings";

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
  fee: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, "Enter the fee as a number, e.g. 5000 (use 0 for free).")
    .transform((v) => Math.round(Number(v) * 100)),
  currency: z.enum(CURRENCIES),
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
    fee: String(formData.get("fee") ?? "0").replace(/,/g, ""),
    currency: formData.get("currency"),
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check the fields." };
  const extra = checkFields(formData.get("formFields") ?? "[]");
  if (extra.error) return { ok: false, message: extra.error };

  const { id, fee, ...rest } = parsed.data;
  await db.programme.update({ where: { id }, data: { ...rest, feeKobo: fee, formFields: extra.fields } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved. The public site now shows these details." };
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
