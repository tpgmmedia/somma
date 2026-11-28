"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { savePaymentSettings, testFlutterwave, type SettingsState } from "@/app/admin/settings-actions";

const input = "w-full rounded-lg border border-line-2 bg-bg px-3 py-2.5 font-mono text-[14px] text-fg focus:border-accent focus:outline-none";
const label = "font-mono text-[11px] uppercase tracking-[0.1em] text-dim";
const help = "text-xs text-dim";

function Status({ state }: { state: SettingsState }) {
  if (!state) return null;
  return (
    <span role="status" className={`text-sm ${state.ok ? "text-ok" : "text-bad"}`}>
      {state.message}
    </span>
  );
}

type Saved = { publicKey: string | null; secretKeyHint: string | null; secretHashHint: string | null };

export function PaymentSettingsForm({ saved, disabled }: { saved: Saved; disabled: boolean }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(savePaymentSettings, null);
  const [show, setShow] = useState(false);
  const hashRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) {
      formRef.current?.querySelectorAll<HTMLInputElement>("input[data-secret]").forEach((i) => (i.value = ""));
    }
  }, [state]);

  const generate = () => {
    const bytes = crypto.getRandomValues(new Uint8Array(24));
    const value = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    if (hashRef.current) {
      hashRef.current.value = value;
      setShow(true);
    }
  };

  return (
    <form ref={formRef} action={action} className="grid gap-5">
      <fieldset disabled={disabled || pending} className="grid gap-5 disabled:opacity-60">
        <div className="grid gap-1.5">
          <label htmlFor="flw-public" className={label}>Public key</label>
          <input id="flw-public" name="publicKey" defaultValue={saved.publicKey ?? ""} placeholder="FLWPUBK_TEST-…-X" className={input} autoComplete="off" spellCheck={false} />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="flw-secret" className={label}>Secret key</label>
          <input
            id="flw-secret"
            name="secretKey"
            data-secret
            type={show ? "text" : "password"}
            placeholder={saved.secretKeyHint ? `Saved, ends with ${saved.secretKeyHint}. Leave blank to keep it.` : "FLWSECK_TEST-…-X"}
            className={input}
            autoComplete="off"
            spellCheck={false}
          />
          <span className={help}>Flutterwave dashboard → Settings → API keys. Stored encrypted; never shown again after saving.</span>
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="flw-hash" className={label}>Webhook secret hash</label>
          <div className="flex gap-2">
            <input
              id="flw-hash"
              ref={hashRef}
              name="secretHash"
              data-secret
              type={show ? "text" : "password"}
              placeholder={saved.secretHashHint ? `Saved, ends with ${saved.secretHashHint}. Leave blank to keep it.` : "Any long random text"}
              className={input}
              autoComplete="off"
              spellCheck={false}
            />
            <button type="button" onClick={generate} className="shrink-0 rounded-lg border border-line-2 px-3 text-sm font-medium hover:border-fg">
              Generate
            </button>
          </div>
          <span className={help}>Paste the same value into Flutterwave → Settings → Webhooks → Secret hash.</span>
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" className="size-4 accent-[#d42b2f]" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show what I type
        </label>
        <div className="grid gap-1.5 md:max-w-sm">
          <label htmlFor="flw-confirm" className={label}>Your password (to confirm)</label>
          <input id="flw-confirm" name="currentPassword" data-secret type="password" required className={input} autoComplete="current-password" />
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={disabled || pending} className="rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-2 disabled:opacity-60">
          {pending ? "Saving…" : "Save keys"}
        </button>
        <Status state={state} />
      </div>
    </form>
  );
}

export function TestConnectionButton({ disabled }: { disabled: boolean }) {
  const [state, action, pending] = useActionState<SettingsState>(testFlutterwave, null);
  return (
    <form action={action} className="flex flex-wrap items-center gap-4">
      <button type="submit" disabled={disabled || pending} className="rounded-full border border-line-2 px-5 py-2.5 text-sm font-semibold hover:border-fg disabled:opacity-60">
        {pending ? "Checking…" : "Test connection"}
      </button>
      <Status state={state} />
    </form>
  );
}
