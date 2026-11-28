"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "@/app/admin/auth-actions";

const input = "w-full rounded-xl border border-line-2 bg-bg px-4 py-3 text-base text-fg focus:border-accent focus:outline-none";
const label = "font-mono text-[11px] uppercase tracking-[0.1em] text-dim";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, null);
  return (
    <form action={action} className="grid gap-5">
      {next && <input type="hidden" name="next" value={next} />}
      {state?.message && (
        <div role="alert" className="rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
          {state.message}
        </div>
      )}
      <div className="grid gap-1.5">
        <label htmlFor="email" className={label}>Email</label>
        <input id="email" name="email" type="email" autoComplete="username" inputMode="email" defaultValue={state?.email} required autoFocus className={input} />
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="password" className={label}>Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={input} />
      </div>
      <button type="submit" disabled={pending} className="mt-2 rounded-full bg-accent px-6 py-3.5 text-base font-semibold text-on-accent hover:bg-accent-2 disabled:opacity-60">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
