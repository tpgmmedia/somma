"use server";

import { revalidatePath } from "next/cache";
import { confirmPassword, requireAdmin } from "@/lib/admin";
import { call } from "@/lib/flutterwave";
import { secretsReady } from "@/lib/secret-box";
import { db } from "@/lib/db";
import { emailHtml, mailReady, sendEmail, whoAmI } from "@/lib/mailer";
import { FLW, MAIL, flutterwaveConfig, mailConfig, writeSetting } from "@/lib/settings";

export type SettingsState = { ok: boolean; message: string } | null;

const text = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim() : "";
};

export async function savePaymentSettings(_prev: SettingsState, fd: FormData): Promise<SettingsState> {
  const me = await requireAdmin();
  if (!secretsReady()) return { ok: false, message: "The server is missing APP_SECRET, so keys cannot be stored safely yet." };
  if (!(await confirmPassword(me.id, fd.get("currentPassword")))) return { ok: false, message: "Enter your current password to confirm." };

  const publicKey = text(fd, "publicKey");
  const secretKey = text(fd, "secretKey");
  const secretHash = text(fd, "secretHash");

  if (publicKey && !/^FLWPUBK(_TEST)?-[\w-]+$/.test(publicKey)) return { ok: false, message: "The public key should start with FLWPUBK- or FLWPUBK_TEST-." };
  if (secretKey && !/^FLWSECK(_TEST)?-[\w-]+$/.test(secretKey)) return { ok: false, message: "The secret key should start with FLWSECK- or FLWSECK_TEST-." };
  if (secretHash && secretHash.length < 16) return { ok: false, message: "Use a webhook secret hash of at least 16 characters (Generate makes one)." };
  if (publicKey && secretKey && publicKey.includes("_TEST") !== secretKey.includes("_TEST")) {
    return { ok: false, message: "One key is a test key and the other is live. Use both test keys or both live keys." };
  }
  if (!publicKey && !secretKey && !secretHash) return { ok: false, message: "Nothing to save. Fill in at least one field." };

  // Blank secret fields keep what is already saved.
  if (publicKey) await writeSetting(FLW.publicKey, publicKey, me.email);
  if (secretKey) await writeSetting(FLW.secretKey, secretKey, me.email);
  if (secretHash) await writeSetting(FLW.secretHash, secretHash, me.email);

  revalidatePath("/", "layout");
  return { ok: true, message: "Saved. Payments use these keys straight away." };
}

export async function testFlutterwave(_prev: SettingsState): Promise<SettingsState> {
  await requireAdmin();
  const cfg = await flutterwaveConfig();
  if (!cfg.secretKey) return { ok: false, message: "Add the secret key first." };
  try {
    await call<unknown>("/balances", undefined, cfg.secretKey);
    return { ok: true, message: `Connected to Flutterwave (${cfg.secretKey.includes("_TEST") ? "test" : "live"} mode).` };
  } catch (err) {
    return { ok: false, message: `Flutterwave refused the key: ${err instanceof Error ? err.message : "unknown error"}` };
  }
}

export async function clearPaymentSettings(fd: FormData) {
  const me = await requireAdmin();
  if (!(await confirmPassword(me.id, fd.get("currentPassword")))) return;
  await Promise.all([writeSetting(FLW.publicKey, null, me.email), writeSetting(FLW.secretKey, null, me.email), writeSetting(FLW.secretHash, null, me.email)]);
  revalidatePath("/", "layout");
}

/* ---------- Email (InboxMail) ---------- */

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i;

export async function saveMailSettings(_prev: SettingsState, fd: FormData): Promise<SettingsState> {
  const me = await requireAdmin();
  if (!secretsReady()) return { ok: false, message: "The server is missing APP_SECRET, so keys cannot be stored safely yet." };
  if (!(await confirmPassword(me.id, fd.get("currentPassword")))) return { ok: false, message: "Enter your current password to confirm." };

  const apiKey = text(fd, "apiKey");
  const from = text(fd, "from").toLowerCase();
  const fromName = text(fd, "fromName").replace(/[\r\n"<>]+/g, " ").slice(0, 100);

  if (apiKey && (apiKey.length < 20 || /\s/.test(apiKey))) return { ok: false, message: "That does not look like an InboxMail API key. Copy it again from InboxMail → Developer → API keys." };
  if (from && !EMAIL.test(from)) return { ok: false, message: "Enter the sending address as a plain email, e.g. admissions@specialopsacademy.org." };
  if (apiKey) {
    try {
      await whoAmI(apiKey);
    } catch (err) {
      return { ok: false, message: `InboxMail refused the key: ${err instanceof Error ? err.message : "unknown error"}` };
    }
  }

  if (apiKey) await writeSetting(MAIL.apiKey, apiKey, me.email);
  if (from) await writeSetting(MAIL.from, from, me.email);
  await writeSetting(MAIL.fromName, fromName || null, me.email);
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Saved. Emails use these settings straight away." };
}

export async function testMail(_prev: SettingsState): Promise<SettingsState> {
  const me = await requireAdmin();
  const cfg = await mailConfig();
  if (!mailReady(cfg)) return { ok: false, message: "Save the API key and the sending address first." };
  let mode = "";
  try {
    const who = await whoAmI(cfg.apiKey);
    mode = who.live ? "live" : "Sandbox (InboxMail captures the email and does not deliver it)";
  } catch (err) {
    return { ok: false, message: `InboxMail refused the key: ${err instanceof Error ? err.message : "unknown error"}` };
  }
  const subject = "SOMMA test email";
  const body = `Hello ${me.name || "there"},\n\nThis is a test from the SOMMA website. If you are reading it, registration emails will reach people too.\n\nSent from ${cfg.from}.`;
  const result = await sendEmail({ to: me.email, subject, text: body, html: emailHtml({ subject, text: body }) }, cfg);
  await db.emailLog.create({
    data: { kind: "TEST", to: me.email, subject, status: result.ok ? "SENT" : "FAILED", providerId: result.ok ? result.id : null, error: result.ok ? null : result.error.slice(0, 500) },
  });
  return result.ok
    ? { ok: true, message: `Sent to ${me.email} from ${cfg.from}. Key mode: ${mode}.` }
    : { ok: false, message: `Not sent: ${result.error}` };
}

export async function clearMailSettings(fd: FormData) {
  const me = await requireAdmin();
  if (!(await confirmPassword(me.id, fd.get("currentPassword")))) return;
  await Promise.all([writeSetting(MAIL.apiKey, null, me.email), writeSetting(MAIL.from, null, me.email), writeSetting(MAIL.fromName, null, me.email)]);
  revalidatePath("/admin", "layout");
}
