import { db } from "@/lib/db";

export const TIMEZONES = [
  "Africa/Lagos",
  "Africa/Accra",
  "Africa/Nairobi",
  "Africa/Johannesburg",
  "Europe/London",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "UTC",
] as const;

export type Speaker = { name: string; role: string };

export function parseSpeakers(value: unknown): Speaker[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((s) => (s && typeof s === "object" ? { name: String((s as Speaker).name ?? "").trim(), role: String((s as Speaker).role ?? "").trim() } : null))
    .filter((s): s is Speaker => Boolean(s && s.name));
}

/** "Name, Role" per line (admin textarea) to speakers. */
export function speakersFromText(text: string): Speaker[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 30)
    .map((l) => {
      const [name, ...rest] = l.split(/\s*[,|–—-]\s+|\s*,\s*/);
      return { name: name.trim().slice(0, 80), role: rest.join(", ").trim().slice(0, 120) };
    })
    .filter((s) => s.name);
}
export const speakersToText = (s: Speaker[]) => s.map((x) => (x.role ? `${x.name}, ${x.role}` : x.name)).join("\n");

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "event";

/* ------------------------------------------------------ time zones */
function offsetMs(date: Date, tz: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** "2027-01-25T18:00" in `tz` → the real instant. */
export function zonedLocalToUtc(local: string, tz: string): Date | null {
  const m = local.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!m) return null;
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  const first = offsetMs(new Date(guess), tz);
  let utc = guess - first;
  const second = offsetMs(new Date(utc), tz);
  if (second !== first) utc = guess - second;
  return new Date(utc);
}

/** The instant → "2027-01-25T18:00" in `tz` (for datetime-local inputs). */
export function utcToZonedLocal(date: Date, tz: string) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      .formatToParts(date)
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

export function formatEventDate(start: Date, end: Date | null, tz: string) {
  const day = new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", day: "numeric", month: "long", year: "numeric" });
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true });
  const zone = new Intl.DateTimeFormat("en-GB", { timeZone: tz, timeZoneName: "short" }).formatToParts(start).find((p) => p.type === "timeZoneName")?.value ?? tz;
  const sameDay = end && day.format(start) === day.format(end);
  const dateText = end && !sameDay ? `${day.format(start)} – ${day.format(end)}` : day.format(start);
  const timeText = end && sameDay ? `${time.format(start)} – ${time.format(end)} ${zone}` : `${time.format(start)} ${zone}`;
  return { dateText, timeText };
}

export const shortDate = (d: Date, tz: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: tz, day: "numeric", month: "short" }).format(d).toUpperCase();

export const isPast = (e: { startsAt: Date; endsAt: Date | null }) => (e.endsAt ?? e.startsAt).getTime() < Date.now();

/* ---------------------------------------------------------- queries */
/** Who holds a seat: confirmed and paid/free, or unpaid but started paying in the last 30 minutes. */
export const seatHoldersWhere = () => ({
  status: "CONFIRMED",
  OR: [{ paymentStatus: { not: "UNPAID" } }, { createdAt: { gt: new Date(Date.now() - 30 * 60000) } }],
});
export async function getPublishedEvents() {
  try {
    const events = await db.event.findMany({
      where: { published: true },
      orderBy: { startsAt: "asc" },
      include: { _count: { select: { registrations: { where: seatHoldersWhere() } } } },
    });
    const upcoming = events.filter((e) => !isPast(e));
    const past = events.filter(isPast).reverse();
    return { upcoming, past };
  } catch (err) {
    console.error("[events] database unavailable", err);
    return { upcoming: [], past: [] };
  }
}

export async function getEventBySlug(slug: string) {
  return db.event.findUnique({
    where: { slug },
    include: { _count: { select: { registrations: { where: seatHoldersWhere() } } } },
  });
}

/** Seats left, or null when the event has no limit. */
export const seatsLeft = (e: { capacity: number | null; _count: { registrations: number } }) =>
  e.capacity == null ? null : Math.max(0, e.capacity - e._count.registrations);
