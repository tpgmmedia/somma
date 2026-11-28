import { cache } from "react";
import { db } from "@/lib/db";
import { seal, unseal } from "@/lib/secret-box";

/** Setting keys. Secret ones are encrypted before they are stored. */
export const FLW = { publicKey: "flutterwave.publicKey", secretKey: "flutterwave.secretKey", secretHash: "flutterwave.secretHash" } as const;
/** Extra questions on public forms (JSON, see src/lib/form-fields.ts). */
export const FORMS = { contact: "forms.contact.fields" } as const;

/** InboxMail (outgoing email). */
export const MAIL = { apiKey: "inboxmail.apiKey", from: "inboxmail.from", fromName: "inboxmail.fromName" } as const;
const SECRET = new Set<string>([FLW.secretKey, FLW.secretHash, MAIL.apiKey]);

/** Reads a setting; null when missing or when it can no longer be decrypted. */
export async function readSetting(key: string): Promise<string | null> {
  const row = await db.setting.findUnique({ where: { key } });
  if (!row) return null;
  try {
    return SECRET.has(key) ? unseal(row.value) : row.value;
  } catch {
    return null; // APP_SECRET changed or missing: treat as not set
  }
}

export async function writeSetting(key: string, value: string | null, updatedBy: string) {
  if (value === null) {
    await db.setting.deleteMany({ where: { key } });
    return;
  }
  const stored = SECRET.has(key) ? seal(value) : value;
  await db.setting.upsert({ where: { key }, create: { key, value: stored, updatedBy }, update: { value: stored, updatedBy } });
}

export type FlutterwaveConfig = {
  secretKey: string | null;
  secretHash: string | null;
  publicKey: string | null;
  source: "admin" | "server" | null; // where the secret key came from
};

/** Flutterwave keys: saved in the admin first, server environment as a fallback. */
export const flutterwaveConfig = cache(async (): Promise<FlutterwaveConfig> => {
  let saved: [string | null, string | null, string | null] = [null, null, null];
  try {
    saved = await Promise.all([readSetting(FLW.secretKey), readSetting(FLW.secretHash), readSetting(FLW.publicKey)]);
  } catch (err) {
    console.error("[settings] could not read payment settings", err);
  }
  const [secretKey, secretHash, publicKey] = saved;
  return {
    secretKey: secretKey ?? process.env.FLW_SECRET_KEY ?? null,
    secretHash: secretHash ?? process.env.FLW_SECRET_HASH ?? null,
    publicKey: publicKey ?? process.env.FLW_PUBLIC_KEY ?? null,
    source: secretKey ? "admin" : process.env.FLW_SECRET_KEY ? "server" : null,
  };
});

export type MailConfig = { apiKey: string | null; from: string | null; fromName: string };

/** InboxMail settings saved in the admin. Email is off until a key and a sending address are saved. */
export const mailConfig = cache(async (): Promise<MailConfig> => {
  let saved: [string | null, string | null, string | null] = [null, null, null];
  try {
    saved = await Promise.all([readSetting(MAIL.apiKey), readSetting(MAIL.from), readSetting(MAIL.fromName)]);
  } catch (err) {
    console.error("[settings] could not read email settings", err);
  }
  const [apiKey, from, fromName] = saved;
  // Server environment as a fallback, like the payment keys.
  return {
    apiKey: apiKey ?? process.env.INBOXMAIL_API_KEY ?? null,
    from: from ?? process.env.INBOXMAIL_FROM ?? null,
    fromName: fromName || process.env.INBOXMAIL_FROM_NAME || "SOMMA",
  };
});

/** Extra questions on the contact form; none when unset or unreadable. */
export async function contactFormFields() {
  const { parseFields } = await import("@/lib/form-fields");
  try {
    return parseFields(await readSetting(FORMS.contact));
  } catch (err) {
    console.error("[settings] could not read contact form questions", err);
    return [];
  }
}
