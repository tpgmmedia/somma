"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { saveMailSettings, testMail, type SettingsState } from "@/app/admin/settings-actions";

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

type Saved = { from: string | null; fromName: string | null; apiKeyHint: string | null };

export function MailSettingsForm({ saved, disabled }: { saved: Saved; disabled: boolean }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveMailSettings, null);
  const [show, setShow] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.querySelectorAll<HTMLInputElement>("input[data-secret]").forEach((i) => (i.value = ""));
  }, [state]);

  return (
    <form ref={formRef} action={action} className="grid gap-5">
      <fieldset disabled={disabled || pending} className="grid gap-5 disabled:opacity-60">
        <div className="grid gap-1.5">
          <label htmlFor="mail-key" className={label}>InboxMail API key</label>
          <input
            id="mail-key"
            name="apiKey"
            data-secret
            type={show ? "text" : "password"}
            placeholder={saved.apiKeyHint ? `Saved, ends with ${saved.apiKeyHint}. Leave blank to keep it.` : "ui_live_…"}
            className={input}
            autoComplete="off"
            spellCheck={false}
          />
          <span className={help}>
            InboxMail → Developer → switch to <strong className="text-fg">Production</strong> → API keys → Create key. A Sandbox key only captures emails; it never delivers them. Stored encrypted.
          </span>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="grid gap-1.5">
            <label htmlFor="mail-from" className={label}>Send from (address)</label>
            <input id="mail-from" name="from" type="email" defaultValue={saved.from ?? ""} placeholder="admissions@specialopsacademy.org" className={input} autoComplete="off" spellCheck={false} />
            <span className={help}>Must be an address (alias) that exists in your InboxMail domain.</span>
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="mail-name" className={label}>Default sender name</label>
            <input id="mail-name" name="fromName" defaultValue={saved.fromName ?? ""} placeholder="SOMMA" maxLength={100} className={input} autoComplete="off" />
            <span className={help}>Each email template can use its own name, e.g. “School of Apologetics”.</span>
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" className="size-4 accent-[#d42b2f]" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show what I type
        </label>
        <div className="grid gap-1.5 md:max-w-sm">
          <label htmlFor="mail-confirm" className={label}>Your password (to confirm)</label>
          <input id="mail-confirm" name="currentPassword" data-secret type="password" required className={input} autoComplete="current-password" />
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={disabled || pending} className="rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-2 disabled:opacity-60">
          {pending ? "Checking and saving…" : "Save email settings"}
        </button>
        <Status state={state} />
      </div>
    </form>
  );
}

export function TestMailButton({ disabled }: { disabled: boolean }) {
  const [state, action, pending] = useActionState<SettingsState>(testMail, null);
  return (
    <form action={action} className="flex flex-wrap items-center gap-4">
      <button type="submit" disabled={disabled || pending} className="rounded-full border border-line-2 px-5 py-2.5 text-sm font-semibold hover:border-fg disabled:opacity-60">
        {pending ? "Sending…" : "Send me a test email"}
      </button>
      <Status state={state} />
    </form>
  );
}
