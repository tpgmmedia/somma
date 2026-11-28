import { redirect } from "next/navigation";
import { cache } from "react";
import { currentAdmin, verifyPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import { LIMITS, allow } from "@/lib/rate-limit";

export type AdminCheck = { ok: true; id: string; email: string; name: string; totpEnabled: boolean } | { ok: false };

/** Signed-in admin (full session), or { ok: false }. */
export const checkAdmin = cache(async (): Promise<AdminCheck> => {
  const admin = await currentAdmin();
  return admin ? { ok: true, ...admin } : { ok: false };
});

/**
 * For server actions and route handlers: throws unless the caller is a
 * signed-in admin with two-step verification turned on. Only the two-step
 * setup actions pass { setup: true } to allow admins who are still setting up.
 */
export async function requireAdmin(opts: { setup?: boolean } = {}) {
  const check = await checkAdmin();
  if (!check.ok) throw new Error("Please sign in to the SOMMA admin.");
  if (!check.totpEnabled && !opts.setup) throw new Error("Turn on two-step verification before using the admin.");
  return check;
}

/** For admin pages: the admin, or a redirect to login / two-step setup. */
export async function adminOrNull() {
  const check = await checkAdmin();
  if (!check.ok) redirect("/admin/login");
  if (!check.totpEnabled) redirect("/admin/security/setup");
  return check;
}

/** Re-checks the signed-in admin's password before a sensitive change (payment keys, team). */
export async function confirmPassword(adminId: string, password: FormDataEntryValue | null) {
  if (typeof password !== "string" || !password || password.length > 200) return false;
  if (!(await allow(LIMITS.twoStep, `reauth:${adminId}`))) return false;
  const user = await db.adminUser.findUnique({ where: { id: adminId }, select: { passwordHash: true } });
  return Boolean(user && (await verifyPassword(password, user.passwordHash)));
}
