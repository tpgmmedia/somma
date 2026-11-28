"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { completeSignIn, login, logout } from "@/lib/auth";
import { LIMITS, TOO_MANY, allow, allowIp, clientIp } from "@/lib/rate-limit";

export type LoginState = { message?: string; email?: string } | null;

const schema = z.object({
  email: z.string().trim().toLowerCase().max(200).pipe(z.email("Enter your email address.")),
  password: z.string().min(1, "Enter your password.").max(200),
});

// Only allow returning to admin pages after sign-in (no open redirects).
const safeNext = (v: FormDataEntryValue | null) =>
  typeof v === "string" && /^\/admin(\/[\w\-/]*)?(\?[\w\-=&%.]*)?$/.test(v) && !v.startsWith("/admin/login") ? v : "/admin";

export async function loginAction(_prev: LoginState, fd: FormData): Promise<LoginState> {
  const parsed = schema.safeParse({ email: fd.get("email"), password: fd.get("password") });
  const email = typeof fd.get("email") === "string" ? String(fd.get("email")).slice(0, 200) : "";
  if (!parsed.success) return { message: parsed.error.issues[0]?.message, email };
  const ip = await clientIp();
  const ok =
    (await allow(LIMITS.loginIp, ip)) && (await allow(LIMITS.loginEmailIp, `${parsed.data.email}|${ip}`)) && (await allow(LIMITS.loginEmail, parsed.data.email));
  if (!ok) return { message: TOO_MANY, email };

  const result = await login(parsed.data.email, parsed.data.password, (await headers()).get("user-agent"));
  if (!result.ok) return { message: result.message, email };
  const next = safeNext(fd.get("next"));
  if (result.twoStep) redirect(`/admin/login/verify${next !== "/admin" ? `?next=${encodeURIComponent(next)}` : ""}`);
  redirect(next);
}

export type CodeState = { message?: string } | null;

export async function verifyCodeAction(_prev: CodeState, fd: FormData): Promise<CodeState> {
  const code = typeof fd.get("code") === "string" ? String(fd.get("code")).trim().slice(0, 20) : "";
  if (!code) return { message: "Enter the 6-digit code from your authenticator app." };
  if (!(await allowIp(LIMITS.twoStep))) return { message: TOO_MANY };
  const result = await completeSignIn(code, (await headers()).get("user-agent"));
  if (!result.ok) {
    if (result.restart) redirect("/admin/login?expired=1");
    return { message: result.message };
  }
  redirect(safeNext(fd.get("next")));
}

export async function logoutAction() {
  await logout();
  redirect("/admin/login");
}
