"use server";

import QRCode from "qrcode";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { endOtherSessions, verifyPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import { LIMITS, TOO_MANY, allow } from "@/lib/rate-limit";
import { seal, secretsReady, unseal } from "@/lib/secret-box";
import { newRecoveryCodes, newTotpSecret, otpauthUri, useRecoveryCode, verifyTotp } from "@/lib/totp";

export type SetupStart = { ok: true; secret: string; qr: string; uri: string } | { ok: false; message: string };

/** Step 1 of setup: a fresh secret (stored encrypted, not active yet) and its QR code. */
export async function startTwoStep(): Promise<SetupStart> {
  const me = await requireAdmin({ setup: true });
  if (!secretsReady()) return { ok: false, message: "The server is missing APP_SECRET." };
  const user = await db.adminUser.findUnique({ where: { id: me.id } });
  if (user?.totpEnabled) return { ok: false, message: "Two-step verification is already on." };
  const secret = newTotpSecret();
  await db.adminUser.update({ where: { id: me.id }, data: { totpSecret: seal(secret), totpLastStep: null } });
  const uri = otpauthUri(secret, me.email);
  const qr = await QRCode.toString(uri, { type: "svg", margin: 1, color: { dark: "#131810", light: "#efedc4" } });
  return { ok: true, secret, qr: `data:image/svg+xml;utf8,${encodeURIComponent(qr)}`, uri };
}

export type ConfirmState = { ok: true; recoveryCodes: string[] } | { ok: false; message: string } | null;

/** Step 2 of setup: prove the app works, then turn it on and hand out recovery codes once. */
export async function confirmTwoStep(_prev: ConfirmState, fd: FormData): Promise<ConfirmState> {
  const me = await requireAdmin({ setup: true });
  if (!(await allow(LIMITS.twoStep, `setup:${me.id}`))) return { ok: false, message: TOO_MANY };
  const code = String(fd.get("code") ?? "").trim();
  const user = await db.adminUser.findUnique({ where: { id: me.id } });
  if (!user?.totpSecret) return { ok: false, message: "Start the setup again." };
  if (user.totpEnabled) return { ok: false, message: "Two-step verification is already on." };
  const step = verifyTotp(unseal(user.totpSecret), code, null);
  if (step === null) return { ok: false, message: "That code is not right. Make sure your phone's time is set automatically, then try the newest code." };
  const { codes, hashes } = newRecoveryCodes();
  await db.adminUser.update({ where: { id: me.id }, data: { totpEnabled: true, totpLastStep: step, recoveryCodes: hashes } });
  await endOtherSessions(me.id);
  // No revalidatePath here: refreshing would redirect away before the recovery codes are shown.
  return { ok: true, recoveryCodes: codes };
}

export type ResetState = { ok: boolean; message: string } | null;

/** Moving to a new phone: password plus a current code (or recovery code) turns two-step off, then setup runs again. */
export async function resetTwoStep(_prev: ResetState, fd: FormData): Promise<ResetState> {
  const me = await requireAdmin();
  if (!(await allow(LIMITS.twoStep, `reset:${me.id}`))) return { ok: false, message: TOO_MANY };
  const parsed = z.object({ password: z.string().min(1).max(200), code: z.string().min(6).max(20) }).safeParse({ password: fd.get("password"), code: fd.get("code") });
  if (!parsed.success) return { ok: false, message: "Enter your password and a current code." };
  const user = await db.adminUser.findUnique({ where: { id: me.id } });
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) return { ok: false, message: "Your password is incorrect." };
  const secret = user.totpSecret ? unseal(user.totpSecret) : null;
  const okCode = (secret && verifyTotp(secret, parsed.data.code, user.totpLastStep) !== null) || useRecoveryCode(parsed.data.code, (user.recoveryCodes as string[]) ?? []) !== null;
  if (!okCode) return { ok: false, message: "That code is not right." };
  await db.adminUser.update({ where: { id: me.id }, data: { totpEnabled: false, totpSecret: null, totpLastStep: null, recoveryCodes: [] } });
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Two-step verification was reset. Set it up on your new phone now." };
}
