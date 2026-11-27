import type { Prisma } from "@prisma/client";
import { REGISTRATION_STATUSES, type RegistrationStatus } from "@/lib/content";

export type RegistrationFilters = { programme?: string; status?: RegistrationStatus; q?: string };

const one = (v: string | string[] | null | undefined) => (Array.isArray(v) ? v[0] : v ?? undefined)?.trim() || undefined;

export function readFilters(params: Record<string, string | string[] | undefined> | URLSearchParams): RegistrationFilters {
  const get = (k: string) => (params instanceof URLSearchParams ? params.get(k) : params[k]);
  const status = one(get("status"));
  return {
    programme: one(get("programme")),
    status: REGISTRATION_STATUSES.includes(status as RegistrationStatus) ? (status as RegistrationStatus) : undefined,
    q: one(get("q"))?.slice(0, 100),
  };
}

export function filtersToWhere(f: RegistrationFilters): Prisma.RegistrationWhereInput {
  return {
    ...(f.programme ? { programme: { slug: f.programme } } : {}),
    ...(f.status ? { status: f.status } : {}),
    ...(f.q
      ? { OR: [{ fullName: { contains: f.q, mode: "insensitive" as const } }, { email: { contains: f.q, mode: "insensitive" as const } }] }
      : {}),
  };
}

export function filtersToQuery(f: RegistrationFilters) {
  const sp = new URLSearchParams();
  if (f.programme) sp.set("programme", f.programme);
  if (f.status) sp.set("status", f.status);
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
