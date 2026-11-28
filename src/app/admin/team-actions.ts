"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { confirmPassword, requireAdmin } from "@/lib/admin";
import { MIN_PASSWORD, endOtherSessions, hashPassword, verifyPassword } from "@/lib/auth";
import { db } from "@/lib/db";

export type TeamState = { ok: boolean; message: string } | null;

const password = z.string().min(MIN_PASSWORD, `Use at least ${MIN_PASSWORD} characters.`).max(200);

export async function addAdmin(_prev: TeamState, fd: FormData): Promise<TeamState> {
  const me = await requireAdmin();
  if (!(await confirmPassword(me.id, fd.get("currentPassword")))) return { ok: false, message: "Enter your own current password to confirm." };
  const parsed = z
    .object({
      name: z.string().trim().min(2, "Enter their name.").max(80),
      email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
      password,
    })
    .safeParse({ name: fd.get("name"), email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check the fields." };
  const { name, email } = parsed.data;
  if (await db.adminUser.findUnique({ where: { email } })) return { ok: false, message: `${email} is already an admin.` };
  await db.adminUser.create({ data: { name, email, passwordHash: await hashPassword(parsed.data.password) } });
  revalidatePath("/admin/team");
  return { ok: true, message: `${name} can now sign in with ${email}. Share the password privately; they will set up two-step verification on first sign-in.` };
}

export async function removeAdmin(fd: FormData) {
  const me = await requireAdmin();
  const id = z.string().min(1).parse(fd.get("id"));
  if (id === me.id) return; // you cannot remove yourself
  if (!(await confirmPassword(me.id, fd.get("currentPassword")))) return;
  if ((await db.adminUser.count()) <= 1) return; // keep at least one admin
  await db.adminUser.delete({ where: { id } }); // their sessions go with them
  revalidatePath("/admin/team");
}

export async function changePassword(_prev: TeamState, fd: FormData): Promise<TeamState> {
  const me = await requireAdmin();
  const parsed = z
    .object({ current: z.string().min(1, "Enter your current password."), next: password, confirm: z.string() })
    .refine((v) => v.next === v.confirm, { message: "The new passwords do not match.", path: ["confirm"] })
    .safeParse({ current: fd.get("current"), next: fd.get("next"), confirm: fd.get("confirm") });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check the fields." };
  const user = await db.adminUser.findUnique({ where: { id: me.id } });
  if (!user || !(await verifyPassword(parsed.data.current, user.passwordHash))) return { ok: false, message: "Your current password is incorrect." };
  await db.adminUser.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(parsed.data.next) } });
  await endOtherSessions(me.id);
  return { ok: true, message: "Password changed. Other devices have been signed out." };
}
