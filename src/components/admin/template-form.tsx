"use client";

import { useActionState } from "react";
import { saveTemplate, sendTemplateTest, type EmailActionState } from "@/app/admin/emails/actions";

const input = "w-full rounded-lg border border-line-2 bg-bg px-3 py-2.5 text-[15px] text-fg focus:border-accent focus:outline-none";
const label = "font-mono text-[11px] uppercase tracking-[0.1em] text-dim";

function Status({ state }: { state: EmailActionState }) {
  if (!state) return null;
  return (
    <span role="status" className={`text-sm ${state.ok ? "text-ok" : "text-bad"}`}>
      {state.message}
    </span>
  );
}

type T = { key: string; subject: string; body: string; fromName: string; enabled: boolean };

export function TemplateForm({ t, placeholders, disabled }: { t: T; placeholders: readonly string[]; disabled: boolean }) {
  const [state, action, pending] = useActionState<EmailActionState, FormData>(saveTemplate, null);
  const [testState, testAction, testing] = useActionState<EmailActionState, FormData>(sendTemplateTest, null);
  const id = t.key.replace(/[^a-z0-9]/gi, "-");
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="key" value={t.key} />
      <div className="grid gap-4 md:grid-cols-[1fr_2fr]">
        <div className="grid gap-1.5">
          <label htmlFor={`${id}-from`} className={label}>Sender name</label>
          <input id={`${id}-from`} name="fromName" defaultValue={t.fromName} maxLength={100} className={input} />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor={`${id}-subject`} className={label}>Subject</label>
          <input id={`${id}-subject`} name="subject" defaultValue={t.subject} maxLength={200} required className={input} />
        </div>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor={`${id}-body`} className={label}>Message</label>
        <textarea id={`${id}-body`} name="body" defaultValue={t.body} rows={14} maxLength={20000} required className={`${input} leading-relaxed`} />
        <span className="text-xs text-dim">
          Placeholders: {placeholders.map((p, i) => (
            <span key={p}>
              {i > 0 && ", "}
              <code className="text-fg">{`{{${p}}}`}</code>
            </span>
          ))}
          . Leave a blank line between paragraphs.
        </span>
      </div>
      <label className="flex items-center gap-2 text-sm text-fg">
        <input type="checkbox" name="enabled" defaultChecked={t.enabled} className="size-4 accent-[#d42b2f]" /> Send this email automatically
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={disabled || pending} className="rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-2 disabled:opacity-60">
          {pending ? "Saving…" : "Save"}
        </button>
        <button type="submit" formAction={testAction} disabled={testing} className="rounded-full border border-line-2 px-5 py-2.5 text-sm font-semibold hover:border-fg disabled:opacity-60">
          {testing ? "Sending…" : "Send me a test"}
        </button>
        <Status state={state} />
        <Status state={testState} />
      </div>
    </form>
  );
}
