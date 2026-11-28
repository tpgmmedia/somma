import { redirect } from "next/navigation";
import { cache } from "react";
import { currentAdmin } from "@/lib/auth";

export type AdminCheck = { ok: true; id: string; email: string; name: string } | { ok: false };

/** Who may use /admin: anyone signed in with an admin account (see src/lib/auth.ts). */
export const checkAdmin = cache(async (): Promise<AdminCheck> => {
  const admin = await currentAdmin();
  return admin ? { ok: true, ...admin } : { ok: false };
});

/** For server actions and route handlers: throws unless the caller is an admin. */
export async function requireAdmin() {
  const check = await checkAdmin();
  if (!check.ok) throw new Error("Please sign in to the SOMMA admin.");
  return check;
}

/** For admin pages: the admin, or a redirect to the login page. */
export async function adminOrNull() {
  const check = await checkAdmin();
  if (!check.ok) redirect("/admin/login");
  return check;
}
