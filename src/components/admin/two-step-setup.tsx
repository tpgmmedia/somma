"use client";

import Link from "next/link";
import { useActionState, useEffect, useState, useTransition } from "react";
import { confirmTwoStep, startTwoStep, type ConfirmState, type SetupStart } from "@/app/admin/security-actions";

export function TwoStepSetup() {
  const [setup, setSetup] = useState<SetupStart | null>(null);
  const [loading, start] = useTransition();
  const [state, action, pending] = useActionState<ConfirmState, FormData>(confirmTwoStep, null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    start(async () => setSetup(await startTwoStep()));
  }, []);

  if (state?.ok) {
    const text = state.recoveryCodes.join("\n");
    return (
      <div className="grid gap-5">
        <div className="rounded-xl border border-ok/40 bg-ok/10 px-4 py-3 text-sm text-ok">Two-step verification is on.</div>
        <div>
          <h2 className="font-display text-2xl font-extrabold uppercase">Save your recovery codes</h2>
          <p className="mt-2 text-sm text-muted">
            Each code works once if you lose your phone. They are shown only now. Keep them somewhere safe, such as a password manager.
          </p>
        </div>
        <ul className="grid grid-cols-2 gap-2 rounded-xl border border-line-2 bg-bg p-4 font-mono text-base">
          {state.recoveryCodes.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true))}
            className="rounded-full border border-line-2 px-5 py-2.5 text-sm font-semibold hover:border-fg"
          >
            {copied ? "Copied" : "Copy codes"}
          </button>
          <Link href="/admin" className="rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-2">
            I have saved them, continue
          </Link>
        </div>
      </div>
    );
  }

  if (!setup || loading) return <p className="text-sm text-muted">Preparing your setup…</p>;
  if (!setup.ok) return <div className="rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">{setup.message}</div>;

  return (
    <div className="grid gap-6">
      <ol className="grid gap-2 text-[15px] text-muted">
        <li>1. Install an authenticator app (Google Authenticator, Microsoft Authenticator or Authy).</li>
        <li>2. In the app, add an account and scan this code. On this phone? Tap “Open in authenticator”.</li>
        <li>3. Enter the 6-digit code the app shows.</li>
      </ol>
      <div className="grid gap-5 md:grid-cols-[220px_1fr] md:items-start">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={setup.qr} alt="QR code for your authenticator app" width={220} height={220} className="rounded-xl" />
        <div className="grid gap-3">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-dim">Or type this key</div>
            <code className="mt-1 block break-all rounded-lg border border-line-2 bg-bg px-3 py-2 font-mono text-sm tracking-wider text-fg">
              {setup.secret.replace(/(.{4})/g, "$1 ").trim()}
            </code>
          </div>
          <a href={setup.uri} className="text-sm text-gold underline md:hidden">Open in authenticator</a>
          <form action={action} className="grid gap-3">
            {state && !state.ok && <div role="alert" className="rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">{state.message}</div>}
            <label htmlFor="setup-code" className="font-mono text-[11px] uppercase tracking-[0.1em] text-dim">Code from the app</label>
            <input
              id="setup-code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              maxLength={6}
              className="w-48 rounded-xl border border-line-2 bg-bg px-4 py-3 text-center font-mono text-2xl tracking-[0.3em] text-fg focus:border-accent focus:outline-none"
            />
            <button type="submit" disabled={pending} className="w-fit rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-2 disabled:opacity-60">
              {pending ? "Checking…" : "Turn on two-step verification"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
