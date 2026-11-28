"use server";

import { revalidatePath } from "next/cache";
import { confirmPassword, requireAdmin } from "@/lib/admin";
import { call } from "@/lib/flutterwave";
import { secretsReady } from "@/lib/secret-box";
import { FLW, flutterwaveConfig, writeSetting } from "@/lib/settings";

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
