import Link from "next/link";
import { redirect } from "next/navigation";
import { CodeForm } from "@/components/admin/code-form";
import { TopoCanvas } from "@/components/site/topo-canvas";
import { pendingSignIn } from "@/lib/auth";

export const metadata = { title: "Two-step verification" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function VerifyPage({ searchParams }: Props) {
  if (!(await pendingSignIn())) redirect("/admin/login?expired=1");
  const next = (await searchParams).next;
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-4 py-16">
      <TopoCanvas variant="hero" seed={9} className="absolute inset-0 h-full w-full opacity-70" />
      <div className="relative w-full max-w-md rounded-3xl border border-line bg-surface/90 p-8 backdrop-blur md:p-10">
        <h1 className="mb-2 font-display text-4xl leading-none font-black uppercase">Two-step verification</h1>
        <p className="mb-6 text-sm text-muted">Open your authenticator app and enter the code for SOMMA Admin.</p>
        <CodeForm next={typeof next === "string" ? next : undefined} />
        <Link href="/admin/login" className="mt-6 inline-block text-sm text-muted hover:text-fg">← Use a different account</Link>
      </div>
    </main>
  );
}
