"use client";

import { useActionState, useEffect, useRef } from "react";
import { addAdmin, changePassword, type TeamState } from "@/app/admin/team-actions";

const input = "w-full rounded-lg border border-line-2 bg-bg px-3 py-2.5 text-[15px] text-fg focus:border-accent focus:outline-none";
const label = "font-mono text-[11px] uppercase tracking-[0.1em] text-dim";

function Status({ state }: { state: TeamState }) {
  if (!state) return null;
  return (
    <span role="status" className={`text-sm ${state.ok ? "text-ok" : "text-bad"}`}>
      {state.message}
    </span>
  );
}

export function AddAdminForm() {
  const [state, action, pending] = useActionState<TeamState, FormData>(addAdmin, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="grid gap-4 rounded-2xl border border-line bg-surface p-6">
      <h2 className="font-display text-2xl font-extrabold uppercase">Add an admin</h2>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="grid gap-1.5">
          <label htmlFor="t-name" className={label}>Name</label>
          <input id="t-name" name="name" className={input} required autoComplete="off" />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="t-email" className={label}>Email</label>
          <input id="t-email" name="email" type="email" className={input} required autoComplete="off" />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="t-pass" className={label}>Starting password</label>
          <input id="t-pass" name="password" type="password" className={input} required minLength={10} autoComplete="new-password" />
        </div>
      </div>
      <p className="text-xs text-dim">At least 10 characters. Share it privately; they can change it after signing in.</p>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-2 disabled:opacity-60">
          {pending ? "Adding…" : "Add admin"}
        </button>
        <Status state={state} />
      </div>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState<TeamState, FormData>(changePassword, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="grid gap-4 rounded-2xl border border-line bg-surface p-6">
      <h2 className="font-display text-2xl font-extrabold uppercase">Change your password</h2>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="grid gap-1.5">
          <label htmlFor="p-current" className={label}>Current password</label>
          <input id="p-current" name="current" type="password" className={input} required autoComplete="current-password" />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="p-next" className={label}>New password</label>
          <input id="p-next" name="next" type="password" className={input} required minLength={10} autoComplete="new-password" />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="p-confirm" className={label}>Repeat new password</label>
          <input id="p-confirm" name="confirm" type="password" className={input} required minLength={10} autoComplete="new-password" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className="rounded-full border border-line-2 px-5 py-2.5 text-sm font-semibold hover:border-fg disabled:opacity-60">
          {pending ? "Saving…" : "Change password"}
        </button>
        <Status state={state} />
      </div>
    </form>
  );
}
