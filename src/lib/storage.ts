import { createHash, createHmac, randomBytes } from "node:crypto";

/**
 * Minimal S3-compatible client (AWS Signature V4) for Neon storage.
 * Env (already in .env.local from the Neon console):
 *   AWS_ENDPOINT_URL_S3, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION
 *   STORAGE_BUCKET (optional, defaults to the existing "public-bucket")
 * Path-style URLs: <endpoint>/<bucket>/<key>.
 */

const sha256 = (data: string | Buffer) => createHash("sha256").update(data).digest("hex");
const hmac = (key: string | Buffer, data: string) => createHmac("sha256", key).update(data).digest();
const encodeKey = (key: string) => key.split("/").map((s) => encodeURIComponent(s)).join("/");

export const bucketName = () => process.env.STORAGE_BUCKET || "public-bucket";
export const storageEnabled = () =>
  Boolean(process.env.AWS_ENDPOINT_URL_S3 && process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);

async function s3(method: "GET" | "PUT" | "HEAD" | "DELETE", path: string, body?: Buffer, extraHeaders: Record<string, string> = {}) {
  const endpoint = new URL(process.env.AWS_ENDPOINT_URL_S3!);
  const region = process.env.AWS_REGION || "us-east-1";
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, ""); // YYYYMMDDTHHMMSSZ
  const day = amzDate.slice(0, 8);
  const payloadHash = sha256(body ?? "");
  const [pathname, query = ""] = path.split("?");
  const canonicalQuery = query
    .split("&")
    .filter(Boolean)
    .map((kv) => kv.split("=").map((x) => encodeURIComponent(decodeURIComponent(x ?? ""))).join("="))
    .sort()
    .join("&");

  const headers: Record<string, string> = {
    host: endpoint.host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
    ...Object.fromEntries(Object.entries(extraHeaders).map(([k, v]) => [k.toLowerCase(), v])),
  };
  const signed = Object.keys(headers).sort();
  const canonicalHeaders = signed.map((k) => `${k}:${headers[k].trim()}\n`).join("");
  const canonicalRequest = [method, pathname, canonicalQuery, canonicalHeaders, signed.join(";"), payloadHash].join("\n");
  const scope = `${day}/${region}/s3/aws4_request`;
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonicalRequest)].join("\n");
  const kDate = hmac(`AWS4${process.env.AWS_SECRET_ACCESS_KEY}`, day);
  const kSigning = hmac(hmac(hmac(kDate, region), "s3"), "aws4_request");
  const signature = createHmac("sha256", kSigning).update(toSign).digest("hex");
  const authorization = `AWS4-HMAC-SHA256 Credential=${process.env.AWS_ACCESS_KEY_ID}/${scope}, SignedHeaders=${signed.join(";")}, Signature=${signature}`;

  const { host: _host, ...sendHeaders } = headers;
  return fetch(`${endpoint.origin}${pathname}${canonicalQuery ? `?${canonicalQuery}` : ""}`, {
    method,
    headers: { ...sendHeaders, Authorization: authorization },
    body: body ? new Uint8Array(body) : undefined,
    cache: "no-store",
  });
}

/** Lists bucket names (used once to check the credentials work). */
export async function listBuckets(): Promise<string[]> {
  const res = await s3("GET", "/");
  const xml = await res.text();
  if (!res.ok) throw new Error(`Storage error ${res.status}: ${xml.slice(0, 200)}`);
  return Array.from(xml.matchAll(/<Name>([^<]+)<\/Name>/g)).map((m) => m[1]);
}

export async function createBucket(name = bucketName()) {
  const res = await s3("PUT", `/${encodeURIComponent(name)}`);
  if (!res.ok && res.status !== 409) throw new Error(`Could not create bucket (${res.status}): ${(await res.text()).slice(0, 200)}`);
}

export async function putObject(key: string, body: Buffer, contentType: string) {
  const res = await s3("PUT", `/${encodeURIComponent(bucketName())}/${encodeKey(key)}`, body, { "content-type": contentType });
  if (!res.ok) throw new Error(`Upload failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
}

export async function getObject(key: string) {
  return s3("GET", `/${encodeURIComponent(bucketName())}/${encodeKey(key)}`);
}

export async function deleteObject(key: string) {
  await s3("DELETE", `/${encodeURIComponent(bucketName())}/${encodeKey(key)}`);
}

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

/** The real image type from the file's first bytes (never trust the browser's claim). */
function sniffImage(b: Buffer): { ext: "jpg" | "png" | "webp"; type: string } | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: "png", type: "image/png" };
  if (b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return { ext: "webp", type: "image/webp" };
  return null;
}

/** Validates and uploads an image File; returns the storage key. */
export async function uploadImage(file: File, prefix: string) {
  if (file.size > MAX_IMAGE_BYTES) throw new Error("Images must be 8 MB or smaller.");
  const body = Buffer.from(await file.arrayBuffer());
  const kind = sniffImage(body);
  if (!kind) throw new Error("Use a JPG, PNG or WebP image.");
  const safePrefix = prefix.toLowerCase().replace(/[^a-z0-9/-]/g, "-").slice(0, 100);
  const key = `${safePrefix}/${Date.now().toString(36)}-${randomBytes(6).toString("hex")}.${kind.ext}`;
  await putObject(key, body, kind.type);
  return key;
}

/** Public URL for a stored file (served through /media). Full URLs pass through unchanged. */
export const mediaUrl = (keyOrUrl: string | null | undefined) =>
  !keyOrUrl ? null : /^https?:\/\//.test(keyOrUrl) || keyOrUrl.startsWith("/") ? keyOrUrl : `/media/${keyOrUrl}`;
