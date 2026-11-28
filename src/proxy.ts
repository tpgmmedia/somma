import { NextResponse, type NextRequest } from "next/server";

// Optimistic gate for /admin: without a session cookie, go straight to the
// login page. The real check (session lookup in Neon) runs in every admin
// page, server action and route handler (src/lib/admin.ts).
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (pathname === "/admin/login" || req.cookies.has("somma_admin")) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = "/admin/login";
  url.search = pathname === "/admin" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/admin/:path*"] };
