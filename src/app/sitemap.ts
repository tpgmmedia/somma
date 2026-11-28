import type { MetadataRoute } from "next";

const BASE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://somma.vercel.app").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    "",
    "/about",
    "/programmes",
    "/programmes/basic-ministry-school",
    "/programmes/school-of-apologetics",
    "/register",
    "/faq",
    "/contact",
    "/privacy",
  ];
  return pages.map((p) => ({ url: `${BASE}${p}`, changeFrequency: "weekly", priority: p === "" ? 1 : 0.7 }));
}
