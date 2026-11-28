import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

/**
 * Encrypts settings at rest with AES-256-GCM. The key comes from APP_SECRET
 * (a long random string set on the server, never stored in the database), so
 * a copy of the database alone cannot reveal payment keys.
 */
export const secretsReady = () => (process.env.APP_SECRET ?? "").length >= 32;

const key = () => {
  if (!secretsReady()) throw new Error("APP_SECRET is not set on the server.");
  return createHash("sha256").update(process.env.APP_SECRET!).digest();
};

export function seal(plain: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return `enc:v1:${iv.toString("base64")}:${cipher.getAuthTag().toString("base64")}:${data.toString("base64")}`;
}

export function unseal(sealed: string) {
  if (!sealed.startsWith("enc:v1:")) return sealed;
  const [, , iv, tag, data] = sealed.split(":");
  const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
}
