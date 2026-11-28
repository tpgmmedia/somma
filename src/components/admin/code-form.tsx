"use client";

import { useActionState } from "react";
import { verifyCodeAction, type CodeState } from "@/app/admin/auth-actions";

export function CodeForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<CodeState, FormData>(verifyCodeAction, null);
  return (
    <form action={action} className="grid gap-5">
      {next && <input type="hidden" name="next" value={next} />}
      {state?.message && (
        <div role="alert" className="rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
          {state.message}
        </div>
      )}
      <div className="grid gap-1.5">
        <label htmlFor="code" className="font-mono text-[11px] uppercase tracking-[0.1em] text-dim">6-digit code</label>
        <input
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          required
          maxLength={20}
          className="w-full rounded-xl border border-line-2 bg-bg px-4 py-3 text-center font-mono text-2xl tracking-[0.4em] text-fg focus:border-accent focus:outline-none"
        />
        <span className="text-xs text-dim">Lost your phone? Enter one of your recovery codes instead.</span>
      </div>
      <button type="submit" disabled={pending} className="rounded-full bg-accent px-6 py-3.5 text-base font-semibold text-on-accent hover:bg-accent-2 disabled:opacity-60">
        {pending ? "Checking…" : "Verify"}
      </button>
    </form>
  );
}
