"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { CONTACT_SUBJECTS } from "@/lib/content";
import { db } from "@/lib/db";
import { LIMITS, TOO_MANY, allowIp } from "@/lib/rate-limit";

type Field = "name" | "email" | "phone" | "subject" | "message";

export type ContactState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Partial<Record<Field, string>>;
  values?: Partial<Record<Field, string>>;
};

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(120, "Keep your name under 120 characters."),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
  phone: z.string().trim().max(40, "Keep this under 40 characters.").optional(),
  subject: z.enum(CONTACT_SUBJECTS, "Choose what your message is about."),
  message: z.string().trim().min(10, "Write at least a sentence so we can help.").max(4000, "Keep your message under 4,000 characters."),
});

export async function sendContactMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  if (formData.get("company")) return { status: "success", message: "Thank you. Your message has been sent." };

  const read = (k: Field) => {
    const v = formData.get(k);
    return typeof v === "string" && v.trim() !== "" ? v : undefined;
  };
  const raw = { name: read("name") ?? "", email: read("email") ?? "", phone: read("phone"), subject: read("subject") ?? "", message: read("message") ?? "" };
  const values = Object.fromEntries(Object.entries(raw).filter(([, v]) => typeof v === "string")) as ContactState["values"];

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: ContactState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0]) as Field] ??= issue.message;
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors, values };
  }

  if (!(await allowIp(LIMITS.contact))) return { status: "error", message: TOO_MANY, values };
  try {
    await db.contactMessage.create({ data: parsed.data });
  } catch (err) {
    console.error("[contact] failed", err);
    return { status: "error", message: "We could not send your message just now. Please try again in a moment.", values };
  }

  revalidatePath("/admin", "layout");
  return { status: "success", message: `Thank you, ${parsed.data.name.split(" ")[0]}. The SOMMA team will reply to ${parsed.data.email}.` };
}
