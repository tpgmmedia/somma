import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { cache } from "react";

export type AdminCheck =
  | { ok: true; email: string; openAccess: boolean }
  | { ok: false; email: string };

function allowlist(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Who may use /admin: signed-in users whose verified email is in ADMIN_EMAILS.
 * During development with ADMIN_EMAILS empty, any signed-in user is let in
 * (openAccess) so the admin can be tried locally. Production with an empty
 * list lets nobody in.
 */
export const checkAdmin = cache(async (): Promise<AdminCheck> => {
  const user = await currentUser();
  if (!user) redirect(`/sign-in?redirect_url=${encodeURIComponent("/admin")}`);

  const verified = user.emailAddresses
    .filter((e) => e.verification?.status === "verified")
    .map((e) => e.emailAddress.toLowerCase());
  const primary = verified[0] ?? user.emailAddresses[0]?.emailAddress ?? "";
  const list = allowlist();

  if (list.length === 0) {
    return process.env.NODE_ENV === "production" ? { ok: false, email: primary } : { ok: true, email: primary, openAccess: true };
  }
  const match = verified.find((e) => list.includes(e));
  return match ? { ok: true, email: match, openAccess: false } : { ok: false, email: primary };
});

/** For admin pages: the admin check, or null (the layout then shows "no access"). */
export async function adminOrNull() {
  const check = await checkAdmin();
  return check.ok ? check : null;
}

/** For server actions and route handlers: throws unless the caller is an admin. */
export async function requireAdmin() {
  const check = await checkAdmin();
  if (!check.ok) throw new Error("You do not have access to the SOMMA admin.");
  return check;
}
