import { timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { db } from "@/lib/db";

/**
 * Flutterwave Standard checkout (API v3, https://developer.flutterwave.com).
 *   FLW_SECRET_KEY   secret key from Flutterwave dashboard > Settings > API keys
 *                    (FLWSECK_TEST-... while testing, FLWSECK-... when live)
 *   FLW_SECRET_HASH  any long random string; set the same value under
 *                    Settings > Webhooks > Secret hash
 * Without FLW_SECRET_KEY, registrations are saved as UNPAID and the team
 * collects the fee another way.
 */
const API = "https://api.flutterwave.com/v3";

export const paymentsEnabled = () => Boolean(process.env.FLW_SECRET_KEY);

type FlwResponse<T> = { status: string; message: string; data: T };

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${process.env.FLW_SECRET_KEY}`, "Content-Type": "application/json" },
    cache: "no-store",
  });
  const json = (await res.json().catch(() => null)) as FlwResponse<T> | null;
  if (!res.ok || json?.status !== "success") throw new Error(json?.message ?? `Flutterwave request failed (${res.status})`);
  return json.data;
}

export type FlwTransaction = {
  id: number;
  tx_ref: string;
  status: string; // "successful" | "failed" | "pending"
  amount: number; // major units, e.g. 5000 for ₦5,000
  currency: string;
  payment_type?: string;
  created_at?: string;
};

/** Verify by Flutterwave's transaction id (what the redirect and webhook give us). */
export const verifyTransaction = (id: string | number) => call<FlwTransaction>(`/transactions/${encodeURIComponent(String(id))}/verify`);

/** Verify by our own reference, when no transaction id is available. */
export const verifyByReference = (txRef: string) => call<FlwTransaction>(`/transactions/verify_by_reference?tx_ref=${encodeURIComponent(txRef)}`);

/** Flutterwave sends the secret hash you configured in the `verif-hash` header. */
export function verifyWebhookHash(received: string | null) {
  const expected = process.env.FLW_SECRET_HASH;
  if (!expected || !received) return false;
  const a = Buffer.from(expected), b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Marks the matching registration as paid if the verified transaction covers it. Safe to call twice. */
export async function applyTransaction(tx: FlwTransaction) {
  const reg = await db.registration.findFirst({ where: { paymentReference: tx.tx_ref } });
  if (!reg || reg.paymentStatus === "PAID") return reg;
  const covers = tx.status === "successful" && tx.currency === reg.currency && Math.round(tx.amount * 100) >= reg.amountKobo;
  if (!covers) return reg;
  return db.registration.update({
    where: { id: reg.id },
    data: {
      paymentStatus: "PAID",
      paidAt: tx.created_at ? new Date(tx.created_at) : new Date(),
      paymentChannel: tx.payment_type ?? null,
      paymentTransactionId: String(tx.id),
    },
  });
}

/** A new unique reference per payment attempt. */
export const newReference = (registrationId: string) => `somma_${registrationId}_${Date.now().toString(36)}`;

/** The site's public origin, for Flutterwave's return link. */
export async function siteOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Starts (or restarts) payment for a registration and returns Flutterwave's checkout link. */
export async function startPayment(
  reg: { id: string; email: string; fullName: string; phone: string | null; amountKobo: number; currency: string },
  programme: { slug: string; name: string },
) {
  const reference = newReference(reg.id);
  await db.registration.update({ where: { id: reg.id }, data: { paymentReference: reference } });
  const origin = await siteOrigin();
  const { link } = await call<{ link: string }>("/payments", {
    method: "POST",
    body: JSON.stringify({
      tx_ref: reference,
      amount: reg.amountKobo / 100,
      currency: reg.currency,
      redirect_url: `${origin}/register/payment`,
      customer: { email: reg.email, name: reg.fullName, ...(reg.phone ? { phonenumber: reg.phone } : {}) },
      customizations: { title: "SOMMA registration", description: `Registration fee: ${programme.name}` },
      meta: { registration_id: reg.id, programme: programme.slug },
    }),
  });
  return link;
}
