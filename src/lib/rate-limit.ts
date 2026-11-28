import { headers } from "next/headers";
import { db } from "@/lib/db";

/**
 * Fixed-window rate limiting stored in Neon, so limits hold across every
 * serverless instance. One atomic upsert per check.
 */

/** The visitor's IP. Vercel sets x-real-ip / x-forwarded-for from the real connection. */
export async function clientIp() {
  const h = await headers();
  return (h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? "unknown").trim().slice(0, 64);
}

export type Limit = { name: string; max: number; windowSeconds: number };

export const LIMITS = {
  loginIp: { name: "login-ip", max: 20, windowSeconds: 15 * 60 },
  loginEmailIp: { name: "login-email-ip", max: 8, windowSeconds: 15 * 60 },
  loginEmail: { name: "login-email", max: 100, windowSeconds: 60 * 60 },
  twoStep: { name: "two-step", max: 10, windowSeconds: 15 * 60 },
  register: { name: "register", max: 10, windowSeconds: 60 * 60 },
  eventRegister: { name: "event-register", max: 10, windowSeconds: 60 * 60 },
  contact: { name: "contact", max: 5, windowSeconds: 60 * 60 },
  payment: { name: "payment", max: 15, windowSeconds: 60 * 60 },
} satisfies Record<string, Limit>;

/** Counts one attempt; returns false when the caller is over the limit. Fails open if the database is unreachable. */
export async function allow(limit: Limit, subject: string) {
  const key = `${limit.name}:${subject}`.slice(0, 200);
  try {
    const rows = await db.$queryRaw<{ count: number }[]>`
      INSERT INTO "RateLimit" ("key", "count", "resetAt")
      VALUES (${key}, 1, now() + make_interval(secs => ${limit.windowSeconds}))
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimit"."resetAt" < now() THEN 1 ELSE "RateLimit"."count" + 1 END,
        "resetAt" = CASE WHEN "RateLimit"."resetAt" < now() THEN now() + make_interval(secs => ${limit.windowSeconds}) ELSE "RateLimit"."resetAt" END
      RETURNING "count"`;
    if (Math.random() < 0.01) await db.rateLimit.deleteMany({ where: { resetAt: { lt: new Date(Date.now() - 86400000) } } });
    return (rows[0]?.count ?? 0) <= limit.max;
  } catch (err) {
    console.error("[rate-limit] check failed", err);
    return true;
  }
}

/** Convenience: limit by the visitor's IP. */
export async function allowIp(limit: Limit) {
  return allow(limit, await clientIp());
}

export const TOO_MANY = "Too many attempts. Please wait a while and try again.";
