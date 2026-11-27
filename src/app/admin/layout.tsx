import type { Metadata } from "next";
import Link from "next/link";
import { SignOutButton, UserButton } from "@clerk/nextjs";
import { AdminClerk } from "@/components/admin/clerk";
import { AdminNav } from "@/components/admin/admin-nav";
import { checkAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const check = await checkAdmin();

  return (
    <AdminClerk>
      <div className="min-h-screen bg-bg font-sans text-fg">
        {check.ok ? (
          <div className="md:grid md:min-h-screen md:grid-cols-[248px_minmax(0,1fr)]">
            <aside className="border-b border-line bg-bg-2 px-4 py-4 md:sticky md:top-0 md:h-screen md:border-r md:border-b-0 md:px-5 md:py-7">
              <div className="mb-4 flex items-center justify-between md:mb-10 md:block">
                <Link href="/admin" className="block">
                  <span className="font-stencil text-3xl tracking-[0.06em]">SOMMA</span>
                  <span className="mt-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-dim">Academy admin</span>
                </Link>
                <div className="md:hidden">
                  <UserButton />
                </div>
              </div>
              <AdminNav />
              <div className="mt-8 hidden border-t border-line pt-6 md:block">
                <Link href="/" className="flex items-center gap-2 text-sm text-muted hover:text-fg">
                  <span className="ico" aria-hidden="true">north_east</span>
                  View public site
                </Link>
              </div>
            </aside>
            <div className="min-w-0">
              <header className="hidden items-center justify-end gap-4 border-b border-line px-10 py-4 md:flex">
                <span className="font-mono text-xs text-dim">{check.email}</span>
                <UserButton />
              </header>
              {check.openAccess && (
                <div className="border-b border-warn/30 bg-warn/10 px-4 py-3 text-sm text-warn md:px-10">
                  Development mode: any signed-in user can open this admin. Set ADMIN_EMAILS in .env before going live.
                </div>
              )}
              <main className="px-4 py-8 md:px-10 md:py-10">{children}</main>
            </div>
          </div>
        ) : (
          <div className="flex min-h-screen flex-col items-center justify-center gap-5 px-4 text-center">
            <span className="font-stencil text-4xl tracking-[0.06em]">SOMMA</span>
            <h1 className="font-display text-5xl font-black uppercase">No access</h1>
            <p className="max-w-md text-muted">
              {check.email || "This account"} is not on the academy&apos;s admin list. Ask an existing admin to add your email.
            </p>
            <div className="flex gap-3">
              <SignOutButton>
                <button type="button" className="rounded-full border border-line-2 px-5 py-2.5 text-sm font-semibold hover:border-fg">
                  Sign out
                </button>
              </SignOutButton>
              <Link href="/" className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent">
                Back to site
              </Link>
            </div>
          </div>
        )}
      </div>
    </AdminClerk>
  );
}
