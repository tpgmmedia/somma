import Link from "next/link";
import { redirect } from "next/navigation";
import { logoutAction } from "@/app/admin/auth-actions";
import { AdminNav } from "@/components/admin/admin-nav";
import { checkAdmin, passesTwoStep } from "@/lib/admin";

// Everything under here needs a signed-in admin.
export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const check = await checkAdmin();
  if (!check.ok) redirect("/admin/login");
  if (!passesTwoStep(check)) redirect("/admin/security/setup");

  const signOut = (
    <form action={logoutAction}>
      <button type="submit" className="rounded-full border border-line-2 px-4 py-2 text-sm font-medium hover:border-fg">
        Sign out
      </button>
    </form>
  );

  return (
    <div className="md:grid md:min-h-screen md:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="border-b border-line bg-bg-2 px-4 py-4 md:sticky md:top-0 md:h-screen md:border-r md:border-b-0 md:px-5 md:py-7">
        <div className="mb-4 flex items-center justify-between md:mb-10 md:block">
          <Link href="/admin" className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/somma-mark.png" alt="" width={34} height={34} />
            <span>
              <span className="block font-stencil text-3xl leading-none tracking-[0.06em]">SOMMA</span>
              <span className="mt-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-dim">Academy admin</span>
            </span>
          </Link>
          <div className="md:hidden">{signOut}</div>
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
          <span className="text-sm text-muted">
            {check.name ? `${check.name} · ` : ""}
            <span className="font-mono text-xs text-dim">{check.email}</span>
          </span>
          {signOut}
        </header>
        {!check.totpEnabled && (
          <div className="border-b border-warn/30 bg-warn/10 px-4 py-3 text-sm text-warn md:px-10">
            Two-step verification is off for your account, so only your password protects it.{" "}
            <Link href="/admin/security/setup" className="font-semibold underline">Set it up</Link>
          </div>
        )}
        <main className="px-4 py-8 md:px-10 md:py-10">{children}</main>
      </div>
    </div>
  );
}
