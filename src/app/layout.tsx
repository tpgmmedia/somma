import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Big_Shoulders, Big_Shoulders_Stencil, Geist, Geist_Mono } from "next/font/google";
import { SITE } from "@/lib/content";
import "./globals.css";

const shoulders = Big_Shoulders({ subsets: ["latin"], variable: "--nf-shoulders", axes: ["opsz"], display: "swap" });
const stencil = Big_Shoulders_Stencil({ subsets: ["latin"], variable: "--nf-stencil", axes: ["opsz"], display: "swap" });
const geist = Geist({ subsets: ["latin"], variable: "--nf-geist", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--nf-geist-mono", display: "swap" });

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${SITE.short} | ${SITE.name}`, template: `%s | ${SITE.short}` },
  description: SITE.description,
  openGraph: { title: `${SITE.short} | ${SITE.name}`, description: SITE.description, type: "website" },
};

export const viewport: Viewport = { themeColor: "#131810", viewportFit: "cover" };

// Runs before paint: marks JS as available and decides whether to play the
// one-time intro. If the motion engine never starts, it un-hides the page.
const boot = `(function(){var d=document.documentElement;d.classList.add('js');try{var p=location.pathname;if(!sessionStorage.getItem('somma-seen')&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!/^\\/(admin|sign-)/.test(p))d.classList.add('intro')}catch(e){}setTimeout(function(){if(!window.__sommaReady)d.classList.remove('js','intro')},5000)})();`;

const ICONS = "add,arrow_forward,calendar_month,check,close,content_copy,dashboard,download,edit,event,groups,how_to_reg,inbox,link,mail,manage_accounts,north_east,school,send,settings,visibility";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en" className={`${shoulders.variable} ${stencil.variable} ${geist.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: boot }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* Material Symbols, subset to the icons the site uses */}
        <link
          rel="stylesheet"
          href={`https://fonts.googleapis.com/css2?family=Material+Symbols+Sharp:opsz,wght,FILL,GRAD@20..48,300..500,0..1,0&icon_names=${ICONS}&display=block`}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
