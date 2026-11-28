import { redirect } from "next/navigation";
import { cache } from "react";
import { currentAdmin, verifyPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import { LIMITS, allow } from "@/lib/rate-limit";

/**
 * Two-step verification is optional for now (the academy asked to switch the
 * requirement off). Admins who turn it on are still asked for a code at every
 * sign-in. Set ADMIN_REQUIRE_TWO_STEP=true to make it compulsory again.
 */
export const TWO_STEP_REQUIRED = process.env.ADMIN_REQUIRE_TWO_STEP === "true";

/** True when this admin may use the admin (two-step on, or not required). */
export const passesTwoStep = (check: { totpEnabled: boolean }) => check.totpEnabled || !TWO_STEP_REQUIRED;

export type AdminCheck = { ok: true; id: string; email: string; name: string; totpEnabled: boolean } | { ok: false };

/** Signed-in admin (full session), or { ok: false }. */
export const checkAdmin = cache(async (): Promise<AdminCheck> => {
  const admin = await currentAdmin();
  return admin ? { ok: true, ...admin } : { ok: false };
});

/**
 * For server actions and route handlers: throws unless the caller is a
 * signed-in admin (with two-step on, when it is required). The two-step setup
 * actions pass { setup: true } so admins can still set it up.
 */
export async function requireAdmin(opts: { setup?: boolean } = {}) {
  const check = await checkAdmin();
  if (!check.ok) throw new Error("Please sign in to the SOMMA admin.");
  if (!passesTwoStep(check) && !opts.setup) throw new Error("Turn on two-step verification before using the admin.");
  return check;
}

/** For admin pages: the admin, or a redirect to login / two-step setup. */
export async function adminOrNull() {
  const check = await checkAdmin();
  if (!check.ok) redirect("/admin/login");
  if (!passesTwoStep(check)) redirect("/admin/security/setup");
  return check;
}

/** Re-checks the signed-in admin's password before a sensitive change (payment keys, team). */
export async function confirmPassword(adminId: string, password: FormDataEntryValue | null) {
  if (typeof password !== "string" || !password || password.length > 200) return false;
  if (!(await allow(LIMITS.twoStep, `reauth:${adminId}`))) return false;
  const user = await db.adminUser.findUnique({ where: { id: adminId }, select: { passwordHash: true } });
  return Boolean(user && (await verifyPassword(password, user.passwordHash)));
}
