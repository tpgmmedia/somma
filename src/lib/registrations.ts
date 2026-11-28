import type { Prisma } from "@prisma/client";
import { PAYMENT_STATUSES, REGISTRATION_STATUSES, type PaymentStatus, type RegistrationStatus } from "@/lib/content";

export type RegistrationFilters = { programme?: string; status?: RegistrationStatus; payment?: PaymentStatus; q?: string };

const one = (v: string | string[] | null | undefined) => (Array.isArray(v) ? v[0] : v ?? undefined)?.trim() || undefined;

export function readFilters(params: Record<string, string | string[] | undefined> | URLSearchParams): RegistrationFilters {
  const get = (k: string) => (params instanceof URLSearchParams ? params.get(k) : params[k]);
  const status = one(get("status"));
  return {
    programme: one(get("programme")),
    status: REGISTRATION_STATUSES.includes(status as RegistrationStatus) ? (status as RegistrationStatus) : undefined,
    payment: PAYMENT_STATUSES.includes(one(get("payment")) as PaymentStatus) ? (one(get("payment")) as PaymentStatus) : undefined,
    q: one(get("q"))?.slice(0, 100),
  };
}

export function filtersToWhere(f: RegistrationFilters): Prisma.RegistrationWhereInput {
  return {
    ...(f.programme ? { programme: { slug: f.programme } } : {}),
    ...(f.status ? { status: f.status } : {}),
    ...(f.payment ? { paymentStatus: f.payment } : {}),
    ...(f.q
      ? { OR: [{ fullName: { contains: f.q, mode: "insensitive" as const } }, { email: { contains: f.q, mode: "insensitive" as const } }] }
      : {}),
  };
}

export function filtersToQuery(f: RegistrationFilters) {
  const sp = new URLSearchParams();
  if (f.programme) sp.set("programme", f.programme);
  if (f.status) sp.set("status", f.status);
  if (f.payment) sp.set("payment", f.payment);
  if (f.q) sp.set("q", f.q);
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export const STATUS_LABEL: Record<RegistrationStatus, string> = {
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  WAITLISTED: "Waitlisted",
  DECLINED: "Declined",
};

export const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  PAID: "Paid",
  UNPAID: "Unpaid",
  NOT_REQUIRED: "No fee",
};
