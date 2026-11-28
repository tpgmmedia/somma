import { timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { flutterwaveConfig } from "@/lib/settings";

/**
 * Flutterwave Standard checkout (API v3, https://developer.flutterwave.com).
 * Keys are entered in the admin (Settings > Payments) and stored encrypted;
 * FLW_SECRET_KEY / FLW_SECRET_HASH env vars still work as a fallback.
 * Without a secret key, registrations are saved as UNPAID and the team
 * collects the fee another way.
 *
 * One flow serves programme and event registrations. The reference says
 * which: somma_p_<id>_<time> or somma_e_<id>_<time>.
 */
const API = "https://api.flutterwave.com/v3";

export const paymentsEnabled = async () => Boolean((await flutterwaveConfig()).secretKey);

type FlwResponse<T> = { status: string; message: string; data: T };

export async function call<T>(path: string, init?: RequestInit, secretKey?: string): Promise<T> {
  const key = secretKey ?? (await flutterwaveConfig()).secretKey;
  if (!key) throw new Error("Flutterwave is not connected. Add the keys in Admin > Settings.");
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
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

export type PaymentKind = "programme" | "event";

/** Verify by Flutterwave's transaction id (what the redirect and webhook give us). */
export const verifyTransaction = (id: string | number) => call<FlwTransaction>(`/transactions/${encodeURIComponent(String(id))}/verify`);

/** Verify by our own reference, when no transaction id is available. */
export const verifyByReference = (txRef: string) => call<FlwTransaction>(`/transactions/verify_by_reference?tx_ref=${encodeURIComponent(txRef)}`);

/** Flutterwave sends the secret hash you configured in the `verif-hash` header. */
export async function verifyWebhookHash(received: string | null) {
  const expected = (await flutterwaveConfig()).secretHash;
  if (!expected || !received) return false;
  const a = Buffer.from(expected), b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}

const kindOf = (ref: string): PaymentKind => (ref.startsWith("somma_e_") ? "event" : "programme");

/** Find whatever a payment reference belongs to, with what the result page needs. */
export async function findByReference(ref: string) {
  if (kindOf(ref) === "event") {
    const r = await db.eventRegistration.findFirst({ where: { paymentReference: ref }, include: { event: true } });
    return r ? { kind: "event" as const, reg: r, title: r.event.title, href: `/events/${r.event.slug}` } : null;
  }
  const r = await db.registration.findFirst({ where: { paymentReference: ref }, include: { programme: true } });
  return r ? { kind: "programme" as const, reg: r, title: r.programme.name, href: `/programmes/${r.programme.slug}` } : null;
}

/** Marks the matching registration as paid if the verified transaction covers it. Safe to call twice. */
export async function applyTransaction(tx: FlwTransaction) {
  const found = await findByReference(tx.tx_ref);
  if (!found || found.reg.paymentStatus === "PAID") return found;
  const { reg } = found;
  const covers = tx.status === "successful" && tx.currency === reg.currency && Math.round(tx.amount * 100) >= reg.amountKobo;
  if (!covers) return found;
  const data = {
    paymentStatus: "PAID",
    paidAt: tx.created_at ? new Date(tx.created_at) : new Date(),
    paymentChannel: tx.payment_type ?? null,
    paymentTransactionId: String(tx.id),
  };
  if (found.kind === "event") await db.eventRegistration.update({ where: { id: reg.id }, data });
  else await db.registration.update({ where: { id: reg.id }, data });
  return findByReference(tx.tx_ref);
}

/** The site's public origin, for Flutterwave's return link. */
export async function siteOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Starts (or restarts) payment and returns Flutterwave's checkout link. */
export async function startPayment(target: {
  kind: PaymentKind;
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  amountKobo: number;
  currency: string;
  title: string;
  slug: string;
}) {
  const reference = `somma_${target.kind === "event" ? "e" : "p"}_${target.id}_${Date.now().toString(36)}`;
  if (target.kind === "event") await db.eventRegistration.update({ where: { id: target.id }, data: { paymentReference: reference } });
  else await db.registration.update({ where: { id: target.id }, data: { paymentReference: reference } });

  const origin = await siteOrigin();
  const { link } = await call<{ link: string }>("/payments", {
    method: "POST",
    body: JSON.stringify({
      tx_ref: reference,
      amount: target.amountKobo / 100,
      currency: target.currency,
      redirect_url: `${origin}/register/payment`,
      customer: { email: target.email, name: target.fullName, ...(target.phone ? { phonenumber: target.phone } : {}) },
      customizations: { title: "SOMMA registration", description: `Registration fee: ${target.title}` },
      meta: { registration_id: target.id, kind: target.kind, slug: target.slug },
    }),
  });
  return link;
}
