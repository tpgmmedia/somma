import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { TopoCanvas } from "@/components/site/topo-canvas";
import { checkAdmin } from "@/lib/admin";
import { db } from "@/lib/db";

export const metadata = { title: "Sign in" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdminLoginPage({ searchParams }: Props) {
  if ((await checkAdmin()).ok) redirect("/admin");
  const next = (await searchParams).next;
  const hasAdmins = (await db.adminUser.count()) > 0;

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-4 py-16">
      <TopoCanvas variant="hero" seed={7} className="absolute inset-0 h-full w-full opacity-70" />
      <div className="relative w-full max-w-md rounded-3xl border border-line bg-surface/90 p-8 backdrop-blur md:p-10">
        <Link href="/" className="mb-8 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/somma-mark.png" alt="" width={40} height={40} />
          <span>
            <span className="block font-stencil text-3xl leading-none tracking-[0.06em]">SOMMA</span>
            <span className="mt-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-dim">Academy admin</span>
          </span>
        </Link>
        <h1 className="mb-6 font-display text-4xl leading-none font-black uppercase">Staff sign in</h1>
        {hasAdmins ? (
          <LoginForm next={typeof next === "string" ? next : undefined} />
        ) : (
          <div className="grid gap-3 text-[15px] text-muted">
            <p>No admin account exists yet. Create the first one from the project folder on your computer:</p>
            <pre className="overflow-x-auto rounded-xl border border-line-2 bg-bg px-4 py-3 font-mono text-sm text-fg">npm run admin:create</pre>
            <p>It asks for your name, email and a password, then you can sign in here.</p>
          </div>
        )}
        <p className="mt-8 font-mono text-[11px] uppercase tracking-[0.1em] text-dim">Staff access only</p>
      </div>
    </main>
  );
}
