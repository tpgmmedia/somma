import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "@/lib/db";
import { unseal } from "@/lib/secret-box";
import { useRecoveryCode, verifyTotp } from "@/lib/totp";

/**
 * Built-in admin authentication.
 * - Passwords: scrypt (N=16384, r=8, p=1, 64-byte key, 16-byte salt).
 * - Sessions: a random 32-byte token in an httpOnly cookie (__Host- prefixed
 *   in production); only its SHA-256 is stored, so a database leak cannot be
 *   replayed. Sessions last 7 days and end on sign-out or password change.
 * - Two-step: after the password, a pending session (10 minutes) waits for a
 *   TOTP or recovery code; only full sessions count as signed in.
 * - Guessing: password attempts are rate limited per IP, per email+IP and per
 *   email (src/lib/rate-limit.ts), with identical answers whether or not the
 *   account exists. 5 wrong two-step codes cancel the pending sign-in.
 */

const PROD = process.env.NODE_ENV === "production";
export const SESSION_COOKIE = PROD ? "__Host-somma_admin" : "somma_admin";
export const PENDING_COOKIE = PROD ? "__Host-somma_2fa" : "somma_2fa";
const SESSION_DAYS = 7;
const PENDING_MINUTES = 10;
const MAX_FAILED_CODES = 5;
export const MIN_PASSWORD = 10;

const cookieOpts = (expires: Date) => ({ httpOnly: true, secure: PROD, sameSite: "lax" as const, path: "/", expires });

function scrypt(password: string, salt: Buffer, N: number, r: number, p: number) {
  return new Promise<Buffer>((resolve, reject) =>
    scryptCb(password.normalize("NFKC"), salt, 64, { N, r, p, maxmem: 64 * 1024 * 1024 }, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 16384, 8, 1);
  return `scrypt$16384$8$1$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [alg, N, r, p, salt, key] = stored.split("$");
  if (alg !== "scrypt" || !salt || !key || password.length > 200) return false;
  const expected = Buffer.from(key, "base64");
  const actual = await scrypt(password, Buffer.from(salt, "base64"), Number(N), Number(r), Number(p));
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// Used when the email is unknown, so the response takes the same time either way.
let dummyHash: Promise<string> | null = null;
const dummy = () => (dummyHash ??= hashPassword(randomBytes(16).toString("hex")));

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

async function startSession(userId: string, userAgent: string | null, pending: boolean) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + (pending ? PENDING_MINUTES * 60000 : SESSION_DAYS * 86400000));
  await db.adminSession.create({ data: { tokenHash: sha256(token), userId, expiresAt, userAgent: userAgent?.slice(0, 300) ?? null, pending } });
  (await cookies()).set(pending ? PENDING_COOKIE : SESSION_COOKIE, token, cookieOpts(expiresAt));
}

export type LoginResult = { ok: true; twoStep: boolean } | { ok: false; message: string };

export async function login(email: string, password: string, userAgent: string | null): Promise<LoginResult> {
  const generic = { ok: false as const, message: "Email or password is incorrect." };
  const user = await db.adminUser.findUnique({ where: { email: email.trim().toLowerCase() } });
  // Same work and same answer whether or not the account exists.
  if (!user) {
    await verifyPassword(password, await dummy());
    return generic;
  }
  if (!(await verifyPassword(password, user.passwordHash))) return generic;

  await db.adminUser.update({ where: { id: user.id }, data: { failedLogins: 0 } });
  await db.adminSession.deleteMany({ where: { userId: user.id, expiresAt: { lt: new Date() } } });
  if (user.totpEnabled) {
    await startSession(user.id, userAgent, true);
    return { ok: true, twoStep: true };
  }
  await db.adminUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await startSession(user.id, userAgent, false);
  return { ok: true, twoStep: false };
}

/** The pending (password-checked) sign-in waiting for a code, or null. */
export async function pendingSignIn() {
  const token = (await cookies()).get(PENDING_COOKIE)?.value;
  if (!token) return null;
  const s = await db.adminSession.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!s || !s.pending || s.expiresAt < new Date()) return null;
  return s;
}

export type CodeResult = { ok: true } | { ok: false; message: string; restart?: boolean };

/** Second step: a 6-digit authenticator code or a recovery code. */
export async function completeSignIn(code: string, userAgent: string | null): Promise<CodeResult> {
  const s = await pendingSignIn();
  if (!s) return { ok: false, message: "Your sign-in expired. Enter your password again.", restart: true };
  const user = s.user;
  let secret: string | null = null;
  try {
    secret = user.totpSecret ? unseal(user.totpSecret) : null;
  } catch {
    secret = null;
  }

  const step = secret ? verifyTotp(secret, code, user.totpLastStep) : null;
  let recoveryLeft: string[] | null = null;
  if (step === null) {
    const hashes = Array.isArray(user.recoveryCodes) ? (user.recoveryCodes as string[]) : [];
    recoveryLeft = useRecoveryCode(code, hashes);
  }
  if (step === null && recoveryLeft === null) {
    // Atomic increment: parallel guesses cannot slip past the limit.
    const { failedLogins: failed } = await db.adminUser.update({ where: { id: user.id }, data: { failedLogins: { increment: 1 } }, select: { failedLogins: true } });
    if (failed >= MAX_FAILED_CODES) {
      await db.adminUser.update({ where: { id: user.id }, data: { failedLogins: 0 } });
      await db.adminSession.delete({ where: { id: s.id } }).catch(() => {});
      (await cookies()).delete(PENDING_COOKIE);
      return { ok: false, message: "Too many wrong codes. Enter your password again.", restart: true };
    }
    return { ok: false, message: "That code is not right. Check your authenticator app and try again." };
  }

  // Conditional write: a code accepted twice at the same moment only counts once.
  const claimed = await db.adminUser.updateMany({
    where: step !== null ? { id: user.id, OR: [{ totpLastStep: null }, { totpLastStep: { lt: step } }] } : { id: user.id, recoveryCodes: { equals: user.recoveryCodes as string[] } },
    data: { failedLogins: 0, lastLoginAt: new Date(), ...(step !== null ? { totpLastStep: step } : { recoveryCodes: recoveryLeft! }) },
  });
  if (claimed.count === 0) return { ok: false, message: "That code was already used. Wait for the next one." };
  await db.adminSession.delete({ where: { id: s.id } }).catch(() => {});
  (await cookies()).delete(PENDING_COOKIE);
  await startSession(user.id, userAgent, false);
  return { ok: true };
}

export async function logout() {
  const jar = await cookies();
  for (const name of [SESSION_COOKIE, PENDING_COOKIE]) {
    const token = jar.get(name)?.value;
    if (token) await db.adminSession.deleteMany({ where: { tokenHash: sha256(token) } });
    jar.delete(name);
  }
}

/** The signed-in admin for this request (full sessions only), or null. */
export const currentAdmin = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.adminSession.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!session || session.pending || session.expiresAt < new Date()) return null;
  const { id, email, name, totpEnabled } = session.user;
  return { id, email, name, totpEnabled };
});

/** Signs out every other session of a user (after a password or two-step change). */
export async function endOtherSessions(userId: string) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  await db.adminSession.deleteMany({ where: { userId, ...(token ? { tokenHash: { not: sha256(token) } } : {}) } });
}
