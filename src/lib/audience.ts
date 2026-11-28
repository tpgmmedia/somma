import { db } from "@/lib/db";

/**
 * Who a bulk email goes to. Keys:
 *   p:<programmeId>:all | p:<programmeId>:paid | p:<programmeId>:accepted
 *   e:<eventId>:all     | e:<eventId>:paid
 */
export type AudienceOption = { key: string; group: string; label: string; count: number };
export type Recipient = { email: string; name: string; context: string; registrationId?: string; eventRegistrationId?: string };

const KEY = /^(p|e):([a-z0-9]{10,40}):(all|paid|accepted)$/;

export async function audienceOptions(): Promise<AudienceOption[]> {
  const [programmes, events, regCounts, evCounts] = await Promise.all([
    db.programme.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true, feeKobo: true } }),
    db.event.findMany({ orderBy: { startsAt: "desc" }, take: 30, select: { id: true, title: true, feeKobo: true, startsAt: true } }),
    db.registration.groupBy({ by: ["programmeId", "status", "paymentStatus"], _count: { _all: true } }),
    db.eventRegistration.groupBy({ by: ["eventId", "status", "paymentStatus"], _count: { _all: true } }),
  ]);
  const options: AudienceOption[] = [];
  for (const p of programmes) {
    const rows = regCounts.filter((r) => r.programmeId === p.id && r.status !== "DECLINED");
    const sum = (f: (r: (typeof rows)[number]) => boolean) => rows.filter(f).reduce((n, r) => n + r._count._all, 0);
    const all = sum(() => true);
    if (all === 0) continue;
    if (p.feeKobo > 0) {
      options.push({ key: `p:${p.id}:paid`, group: p.name, label: "Paid", count: sum((r) => r.paymentStatus === "PAID") });
      options.push({ key: `p:${p.id}:all`, group: p.name, label: "Everyone who registered (paid or not)", count: all });
    } else {
      options.push({ key: `p:${p.id}:all`, group: p.name, label: "Everyone who registered", count: all });
    }
    const accepted = sum((r) => r.status === "ACCEPTED");
    if (accepted) options.push({ key: `p:${p.id}:accepted`, group: p.name, label: "Accepted", count: accepted });
  }
  for (const e of events) {
    const rows = evCounts.filter((r) => r.eventId === e.id && r.status === "CONFIRMED");
    const all = rows.reduce((n, r) => n + r._count._all, 0);
    if (all === 0) continue;
    if (e.feeKobo > 0) {
      options.push({ key: `e:${e.id}:paid`, group: `Event · ${e.title}`, label: "Paid", count: rows.filter((r) => r.paymentStatus === "PAID").reduce((n, r) => n + r._count._all, 0) });
      options.push({ key: `e:${e.id}:all`, group: `Event · ${e.title}`, label: "Everyone who registered (paid or not)", count: all });
    } else {
      options.push({ key: `e:${e.id}:all`, group: `Event · ${e.title}`, label: "Everyone who registered", count: all });
    }
  }
  return options;
}

/** Resolves an audience key to its people, one entry per email address. */
export async function audienceRecipients(key: string): Promise<{ label: string; recipients: Recipient[] } | null> {
  const m = KEY.exec(key);
  if (!m) return null;
  const [, kind, id, filter] = m;
  const seen = new Set<string>();
  const unique = <T extends { email: string }>(list: T[]) =>
    list.filter((r) => {
      const k = r.email.trim().toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });

  if (kind === "p") {
    const programme = await db.programme.findUnique({ where: { id }, select: { name: true } });
    if (!programme) return null;
    const rows = await db.registration.findMany({
      where: {
        programmeId: id,
        status: filter === "accepted" ? "ACCEPTED" : { not: "DECLINED" },
        ...(filter === "paid" ? { paymentStatus: "PAID" } : {}),
      },
      select: { id: true, email: true, fullName: true },
      orderBy: { createdAt: "asc" },
    });
    const label = `${programme.name} · ${filter === "paid" ? "Paid" : filter === "accepted" ? "Accepted" : "Everyone who registered"}`;
    return { label, recipients: unique(rows.map((r) => ({ email: r.email, name: r.fullName, context: programme.name, registrationId: r.id }))) };
  }

  if (filter === "accepted") return null;
  const event = await db.event.findUnique({ where: { id }, select: { title: true } });
  if (!event) return null;
  const rows = await db.eventRegistration.findMany({
    where: { eventId: id, status: "CONFIRMED", ...(filter === "paid" ? { paymentStatus: "PAID" } : {}) },
    select: { id: true, email: true, fullName: true },
    orderBy: { createdAt: "asc" },
  });
  const label = `${event.title} · ${filter === "paid" ? "Paid" : "Everyone who registered"}`;
  return { label, recipients: unique(rows.map((r) => ({ email: r.email, name: r.fullName, context: event.title, eventRegistrationId: r.id }))) };
}
