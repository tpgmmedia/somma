import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Event flyers are uploaded through a server action (images up to 8 MB).
  experimental: { serverActions: { bodySizeLimit: "10mb" } },
  async redirects() {
    return [
      { source: "/sign-in/:path*", destination: "/admin/login", permanent: true },
      { source: "/sign-up/:path*", destination: "/admin/login", permanent: true },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
