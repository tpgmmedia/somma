import { removeAdmin } from "@/app/admin/team-actions";
import { AddAdminForm, ChangePasswordForm, ResetTwoStepForm } from "@/components/admin/team-forms";
import { PageTitle, fmtDate } from "@/components/admin/ui";
import { adminOrNull } from "@/lib/admin";
import { db } from "@/lib/db";

export const metadata = { title: "Team" };

export default async function TeamPage() {
  const me = await adminOrNull();
  const admins = await db.adminUser.findMany({ orderBy: { createdAt: "asc" }, select: { id: true, name: true, email: true, lastLoginAt: true, createdAt: true, totpEnabled: true } });

  return (
    <>
      <PageTitle title="Team" sub="Everyone here can sign in to the admin and manage registrations, events and programmes." />
      <ul className="mb-8 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
        {admins.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="min-w-0">
              <div className="font-medium">
                {a.name || a.email}
                {a.id === me.id && <span className="ml-2 font-mono text-[11px] text-gold">You</span>}
                <span className={`ml-2 font-mono text-[11px] ${a.totpEnabled ? "text-ok" : "text-warn"}`}>{a.totpEnabled ? "Two-step on" : "Two-step not set up"}</span>
              </div>
              <div className="text-sm text-muted">{a.email}</div>
            </div>
            <div className="flex items-center gap-4">
              <span className="font-mono text-xs text-dim">{a.lastLoginAt ? `Last sign-in ${fmtDate(a.lastLoginAt)}` : "Never signed in"}</span>
              {a.id !== me.id && admins.length > 1 && (
                <details className="relative">
                  <summary className="cursor-pointer list-none rounded-full border border-bad/40 px-3 py-1.5 text-xs font-medium text-bad hover:bg-bad/10">Remove</summary>
                  <form action={removeAdmin} className="absolute right-0 z-10 mt-2 grid w-64 gap-2 rounded-xl border border-line-2 bg-raise p-3">
                    <input type="hidden" name="id" value={a.id} />
                    <input name="currentPassword" type="password" required placeholder="Your password to confirm" autoComplete="current-password" className="rounded-lg border border-line-2 bg-bg px-3 py-2 text-sm text-fg focus:border-accent focus:outline-none" />
                    <button type="submit" className="rounded-full bg-bad px-3 py-2 text-xs font-semibold text-bg">Remove {a.name || a.email}</button>
                  </form>
                </details>
              )}
            </div>
          </li>
        ))}
      </ul>
      <div className="grid gap-6">
        <AddAdminForm />
        <ChangePasswordForm />
        <ResetTwoStepForm />
      </div>
    </>
  );
}
