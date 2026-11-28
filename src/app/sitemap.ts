import type { MetadataRoute } from "next";
import { getPublishedEvents } from "@/lib/events";
import { getProgrammes } from "@/lib/programmes";

export const dynamic = "force-dynamic";

const BASE = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ upcoming, past }, programmes] = await Promise.all([getPublishedEvents(), getProgrammes()]);
  const pages = ["", "/about", "/programmes", ...programmes.map((p) => `/programmes/${p.slug}`), "/events", "/register", "/faq", "/contact", "/privacy"];
  return [
    ...pages.map((p) => ({ url: `${BASE}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...[...upcoming, ...past].map((e) => ({ url: `${BASE}/events/${e.slug}`, lastModified: e.updatedAt, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
