"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { sendRegistrationConfirmation } from "@/lib/notify";
import { formatMoney } from "@/lib/money";
import { paymentsEnabled, startPayment } from "@/lib/flutterwave";
import { LIMITS, TOO_MANY, allowIp } from "@/lib/rate-limit";
import { SITE } from "@/lib/content";
import { parseFields, readAnswers, type AnswerInput } from "@/lib/form-fields";

export type RegisterState = {
  status: "idle" | "success" | "error" | "redirect";
  message?: string;
  url?: string;
  fieldErrors?: Record<string, string>;
  values?: Partial<Record<Field, string>>;
  answers?: AnswerInput;
};

type Field = "programme" | "fullName" | "email" | "phone" | "country" | "church" | "motivation" | "commit";

const required = (msg: string, max: number) => z.string().trim().min(2, msg).max(max, `Keep this under ${max} characters.`);

const schema = z.object({
  programme: z.string().min(1, "Choose a programme."),
  fullName: z.string().trim().min(2, "Enter your full name.").max(120, "Keep your name under 120 characters."),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
  phone: z.string().trim().min(7, "Enter your phone or WhatsApp number.").max(40, "Keep this under 40 characters.").regex(/^\+?[0-9 ()-]{7,40}$/, "Use digits only, with an optional + for the country code."),
  country: required("Enter your country.", 80),
  church: required("Enter your church or ministry.", 160),
  motivation: z.string().trim().min(10, "Tell us in a sentence or two why you want to join.").max(1500, "Keep this under 1,500 characters."),
  commit: z.literal("on", "Please confirm you will take part fully."),
});

export async function registerForProgramme(_prev: RegisterState, formData: FormData): Promise<RegisterState> {
  // Bots fill the hidden field; humans never see it.
  if (formData.get("company")) return { status: "success", message: "Thank you. Your registration has been received." };

  const read = (k: Field) => {
    const v = formData.get(k);
    return typeof v === "string" && v.trim() !== "" ? v : undefined;
  };
  const raw = {
    programme: read("programme") ?? "",
    fullName: read("fullName") ?? "",
    email: read("email") ?? "",
    phone: read("phone") ?? "",
    country: read("country") ?? "",
    church: read("church") ?? "",
    motivation: read("motivation") ?? "",
    commit: read("commit"),
  };
  // Everything typed comes back after an error, including the commitment tick.
  const values = Object.fromEntries(Object.entries(raw).filter(([, v]) => typeof v === "string")) as RegisterState["values"];

  const parsed = schema.safeParse(raw);
  // The chosen programme's extra questions are checked together with the standard fields.
  const chosen = /^[a-z0-9-]{1,80}$/.test(raw.programme) ? await db.programme.findUnique({ where: { slug: raw.programme }, select: { formFields: true } }) : null;
  const extra = readAnswers(parseFields(chosen?.formFields), formData);
  if (!parsed.success || Object.keys(extra.errors).length) {
    const fieldErrors: Record<string, string> = { ...extra.errors };
    if (!parsed.success) for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors, values, answers: extra.raw };
  }
  const data = parsed.data;
  if (!(await allowIp(LIMITS.register))) return { status: "error", message: TOO_MANY, values, answers: extra.raw };

  const programme = await db.programme.findUnique({ where: { slug: data.programme } });
  if (!programme || !programme.published) return { status: "error", message: "That programme is no longer available. Please choose another.", values, answers: extra.raw };
  if (!programme.registrationOpen) {
    return { status: "error", message: `Registration for ${programme.name} is closed. ${programme.registrationNote}.`, values, answers: extra.raw };
  }

  const fee = programme.feeKobo;
  const feeText = formatMoney(fee, programme.currency);

  // One registration per person per programme. If they registered before but
  // never paid, send them back to payment instead of turning them away.
  let reg = await db.registration.findUnique({ where: { programmeId_email: { programmeId: programme.id, email: data.email } } });
  const doneMessage = `You are registered for ${programme.name}. The SOMMA team will contact you at ${data.email} with the next steps.`;
  if (reg && (reg.paymentStatus === "PAID" || fee === 0)) return { status: "success", message: doneMessage };
  if (reg && reg.status === "DECLINED") return { status: "error", message: `Please email ${SITE.admissionsEmail} about this registration.`, values, answers: extra.raw };

  try {
    if (!reg) {
      reg = await db.registration.create({
        data: {
          programmeId: programme.id,
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          country: data.country,
          church: data.church,
          motivation: data.motivation,
          answers: extra.answers,
          amountKobo: fee,
          currency: programme.currency,
          paymentStatus: fee > 0 ? "UNPAID" : "NOT_REQUIRED",
        },
      });
    } else {
      reg = await db.registration.update({ where: { id: reg.id }, data: { amountKobo: fee, currency: programme.currency, answers: extra.answers } });
    }
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { status: "success", message: doneMessage };
    }
    console.error("[register] failed", err);
    return { status: "error", message: "We could not save your registration just now. Please try again in a moment.", values, answers: extra.raw };
  }
  revalidatePath("/admin", "layout");

  if (fee === 0) {
    const regId = reg.id;
    after(() => sendRegistrationConfirmation("programme", regId));
    return { status: "success", message: `You are registered for ${programme.name}. The SOMMA team will contact you at ${data.email} with the next steps.` };
  }

  if (!(await paymentsEnabled())) {
    return {
      status: "success",
      message: `Your place in ${programme.name} is reserved. The registration fee is ${feeText}; the SOMMA team will contact you at ${data.email} about payment.`,
    };
  }

  try {
    const url = await startPayment({
      kind: "programme",
      id: reg.id,
      email: data.email,
      fullName: data.fullName,
      phone: data.phone ?? null,
      amountKobo: reg.amountKobo,
      currency: reg.currency,
      title: programme.name,
      slug: programme.slug,
    });
    return { status: "redirect", url, message: `Taking you to secure payment of ${feeText}…` };
  } catch (err) {
    console.error("[register] payment start failed", err);
    return {
      status: "success",
      message: `Your place in ${programme.name} is saved, but we could not open the payment page just now. The SOMMA team will contact you at ${data.email} about the ${feeText} fee.`,
    };
  }
}

/** "Try payment again" from the payment result page (programmes and events). */
export async function retryPayment(formData: FormData) {
  const id = z.string().min(1).parse(formData.get("registrationId"));
  const kind = formData.get("kind") === "event" ? "event" : "programme";
  if (!(await paymentsEnabled()) || !(await allowIp(LIMITS.payment))) return;
  let url: string | null = null;
  if (kind === "event") {
    const reg = await db.eventRegistration.findUnique({ where: { id }, include: { event: { select: { slug: true, title: true } } } });
    if (!reg || reg.paymentStatus !== "UNPAID" || reg.status === "CANCELLED") return;
    url = await startPayment({ kind, id: reg.id, email: reg.email, fullName: reg.fullName, phone: reg.phone, amountKobo: reg.amountKobo, currency: reg.currency, title: reg.event.title, slug: reg.event.slug });
  } else {
    const reg = await db.registration.findUnique({ where: { id }, include: { programme: { select: { slug: true, name: true } } } });
    if (!reg || reg.paymentStatus !== "UNPAID" || reg.status === "DECLINED") return;
    url = await startPayment({ kind, id: reg.id, email: reg.email, fullName: reg.fullName, phone: reg.phone, amountKobo: reg.amountKobo, currency: reg.currency, title: reg.programme.name, slug: reg.programme.slug });
  }
  redirect(url);
}
