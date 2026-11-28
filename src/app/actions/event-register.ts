"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { sendRegistrationConfirmation } from "@/lib/notify";
import { isPast, seatHoldersWhere, seatsLeft } from "@/lib/events";
import { LIMITS, TOO_MANY, allowIp } from "@/lib/rate-limit";
import { paymentsEnabled, startPayment } from "@/lib/flutterwave";
import { formatMoney } from "@/lib/money";
import { SITE } from "@/lib/content";
import { parseFields, readAnswers, type AnswerInput } from "@/lib/form-fields";

type Field = "fullName" | "email" | "phone" | "church";

export type EventRegisterState = {
  status: "idle" | "success" | "error" | "redirect";
  message?: string;
  url?: string;
  joinDetails?: string | null;
  fieldErrors?: Record<string, string>;
  values?: Partial<Record<Field, string>>;
  answers?: AnswerInput;
};

const schema = z.object({
  eventId: z.string().min(1),
  fullName: z.string().trim().min(2, "Enter your full name.").max(120, "Keep your name under 120 characters."),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
  phone: z.string().trim().min(7, "Enter your phone or WhatsApp number.").max(40, "Keep this under 40 characters.").regex(/^\+?[0-9 ()-]{7,40}$/, "Use digits only, with an optional + for the country code."),
  church: z.string().trim().min(2, "Enter your church or ministry.").max(160, "Keep this under 160 characters."),
});

export async function registerForEvent(_prev: EventRegisterState, formData: FormData): Promise<EventRegisterState> {
  if (formData.get("company")) return { status: "success", message: "Thank you. You are registered." };

  const read = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" && v.trim() !== "" ? v : undefined;
  };
  const raw = { eventId: read("eventId") ?? "", fullName: read("fullName") ?? "", email: read("email") ?? "", phone: read("phone") ?? "", church: read("church") ?? "" };
  const values = { fullName: raw.fullName, email: raw.email, phone: raw.phone, church: raw.church };

  const parsed = schema.safeParse(raw);
  // This event's extra questions are checked together with the standard fields.
  const forFields = /^[a-z0-9]{10,40}$/.test(raw.eventId) ? await db.event.findUnique({ where: { id: raw.eventId }, select: { formFields: true } }) : null;
  const extra = readAnswers(parseFields(forFields?.formFields), formData);
  if (!parsed.success || Object.keys(extra.errors).length) {
    const fieldErrors: Record<string, string> = { ...extra.errors };
    if (!parsed.success) for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors, values, answers: extra.raw };
  }
  const data = parsed.data;
  if (!(await allowIp(LIMITS.eventRegister))) return { status: "error", message: TOO_MANY, values, answers: extra.raw };

  const event = await db.event.findUnique({
    where: { id: data.eventId },
    include: { _count: { select: { registrations: { where: seatHoldersWhere() } } } },
  });
  if (!event || !event.published) return { status: "error", message: "This event is no longer available.", values, answers: extra.raw };
  if (!event.registrationOpen || isPast(event)) return { status: "error", message: "Registration for this event is closed.", values, answers: extra.raw };

  const fee = event.feeKobo;
  let reg = await db.eventRegistration.findUnique({ where: { eventId_email: { eventId: event.id, email: data.email } } });
  const doneMessage = `You are registered for ${event.title}. The SOMMA team will keep in touch at ${data.email}.`;
  if (reg && reg.status === "CANCELLED") return { status: "error", message: `Please email ${SITE.admissionsEmail} about this registration.`, values, answers: extra.raw };
  if (reg && (reg.paymentStatus !== "UNPAID" || fee === 0)) return { status: "success", message: doneMessage, joinDetails: fee === 0 ? event.joinDetails : null };
  if (!reg && seatsLeft(event) === 0) return { status: "error", message: "Sorry, this event is fully booked.", values, answers: extra.raw };

  try {
    reg = reg
      ? await db.eventRegistration.update({ where: { id: reg.id }, data: { amountKobo: fee, currency: event.currency, answers: extra.answers } })
      : await db.eventRegistration.create({
          data: {
            eventId: event.id,
            fullName: data.fullName,
            email: data.email,
            phone: data.phone,
            church: data.church,
            answers: extra.answers,
            amountKobo: fee,
            currency: event.currency,
            paymentStatus: fee > 0 ? "UNPAID" : "NOT_REQUIRED",
          },
        });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { status: "success", message: doneMessage, joinDetails: fee === 0 ? event.joinDetails : null };
    }
    console.error("[event register] failed", err);
    return { status: "error", message: "We could not save your registration just now. Please try again in a moment.", values, answers: extra.raw };
  }
  revalidatePath("/admin", "layout");
  revalidatePath(`/events/${event.slug}`);

  if (fee === 0) {
    const regId = reg.id;
    after(() => sendRegistrationConfirmation("event", regId));
    return { status: "success", message: `You are registered for ${event.title}. The SOMMA team will keep in touch at ${data.email}.`, joinDetails: event.joinDetails };
  }
  const feeText = formatMoney(fee, event.currency);
  if (!(await paymentsEnabled())) {
    return { status: "success", message: `Your place at ${event.title} is reserved. The fee is ${feeText}; the SOMMA team will contact you at ${data.email} about payment.` };
  }
  try {
    const url = await startPayment({
      kind: "event",
      id: reg.id,
      email: data.email,
      fullName: data.fullName,
      phone: data.phone ?? null,
      amountKobo: reg.amountKobo,
      currency: reg.currency,
      title: event.title,
      slug: event.slug,
    });
    return { status: "redirect", url, message: `Taking you to secure payment of ${feeText}…` };
  } catch (err) {
    console.error("[event register] payment start failed", err);
    return { status: "success", message: `Your place is saved, but we could not open the payment page just now. The SOMMA team will contact you at ${data.email} about the ${feeText} fee.` };
  }
}
