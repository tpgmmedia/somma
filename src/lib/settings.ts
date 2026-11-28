import { cache } from "react";
import { db } from "@/lib/db";
import { seal, unseal } from "@/lib/secret-box";

/** Setting keys. Secret ones are encrypted before they are stored. */
export const FLW = { publicKey: "flutterwave.publicKey", secretKey: "flutterwave.secretKey", secretHash: "flutterwave.secretHash" } as const;
const SECRET = new Set<string>([FLW.secretKey, FLW.secretHash]);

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
