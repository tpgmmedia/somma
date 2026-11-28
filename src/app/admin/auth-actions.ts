"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { login, logout } from "@/lib/auth";

export type LoginState = { message?: string; email?: string } | null;

const schema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter your email address.")),
  password: z.string().min(1, "Enter your password.").max(200),
});

// Only allow returning to admin pages after sign-in.
const safeNext = (v: FormDataEntryValue | null) => (typeof v === "string" && /^\/admin(\/[\w\-/?=&%.]*)?$/.test(v) && !v.startsWith("/admin/login") ? v : "/admin");

export async function loginAction(_prev: LoginState, fd: FormData): Promise<LoginState> {
  const parsed = schema.safeParse({ email: fd.get("email"), password: fd.get("password") });
  const email = typeof fd.get("email") === "string" ? String(fd.get("email")) : "";
  if (!parsed.success) return { message: parsed.error.issues[0]?.message, email };
  const result = await login(parsed.data.email, parsed.data.password, (await headers()).get("user-agent"));
  if (!result.ok) return { message: result.message, email };
  redirect(safeNext(fd.get("next")));
}

export async function logoutAction() {
  await logout();
  redirect("/admin/login");
}
