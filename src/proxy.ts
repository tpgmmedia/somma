import { clerkMiddleware } from "@clerk/nextjs/server";

// Clerk runs only on the admin and sign-in routes, so the public site stays
// free of auth overhead. Access itself is checked in every admin page,
// server action and route handler (src/lib/admin.ts), not by path matching.
export default clerkMiddleware();

export const config = {
  matcher: ["/admin(.*)", "/sign-in(.*)", "/sign-up(.*)"],
};
