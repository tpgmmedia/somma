/** Format an amount in the smallest unit (kobo for NGN) for display, e.g. 500000 → "₦5,000". */
export function formatMoney(minor: number, currency = "NGN") {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: minor % 100 === 0 ? 0 : 2 }).format(minor / 100);
}

/** Currencies offered for programme fees (all supported by Flutterwave). */
export const CURRENCIES = ["NGN", "USD", "GHS", "KES", "ZAR", "GBP"] as const;
