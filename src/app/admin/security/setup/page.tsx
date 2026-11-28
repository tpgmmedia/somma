import Link from "next/link";
import { redirect } from "next/navigation";
import { logoutAction } from "@/app/admin/auth-actions";
import { TwoStepSetup } from "@/components/admin/two-step-setup";
import { TWO_STEP_REQUIRED, checkAdmin } from "@/lib/admin";

export const metadata = { title: "Set up two-step verification" };

// Two-step setup. Compulsory only when ADMIN_REQUIRE_TWO_STEP=true; otherwise optional.
export default async function SecuritySetupPage() {
  const check = await checkAdmin();
  if (!check.ok) redirect("/admin/login");
  if (check.totpEnabled) redirect("/admin");

  return (
    <main className="grid min-h-screen place-items-center px-4 py-16">
      <div className="w-full max-w-2xl rounded-3xl border border-line bg-surface p-8 md:p-10">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl leading-none font-black uppercase">Protect your account</h1>
            <p className="mt-3 max-w-lg text-sm text-muted">
              The SOMMA admin handles registrations and payments. With two-step on, signing in needs your password and a code from your phone.
            </p>
          </div>
          {TWO_STEP_REQUIRED ? (
            <form action={logoutAction}>
              <button type="submit" className="rounded-full border border-line-2 px-4 py-2 text-sm font-medium hover:border-fg">Sign out</button>
            </form>
          ) : (
            <Link href="/admin" className="shrink-0 rounded-full border border-line-2 px-4 py-2 text-sm font-medium hover:border-fg">Not now</Link>
          )}
        </div>
        <TwoStepSetup />
      </div>
    </main>
  );
}
