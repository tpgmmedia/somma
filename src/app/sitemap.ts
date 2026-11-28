import type { MetadataRoute } from "next";
import { getPublishedEvents } from "@/lib/events";

export const dynamic = "force-dynamic";

const BASE = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/about", "/programmes", "/programmes/basic-ministry-school", "/programmes/school-of-apologetics", "/programmes/young-ministers-training-school", "/events", "/register", "/faq", "/contact", "/privacy"];
  const { upcoming, past } = await getPublishedEvents();
  return [
    ...pages.map((p) => ({ url: `${BASE}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...[...upcoming, ...past].map((e) => ({ url: `${BASE}/events/${e.slug}`, lastModified: e.updatedAt, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
