"use client";

import { useActionState, useMemo, useState } from "react";
import { sendBroadcast, sendBroadcastTest, type EmailActionState } from "@/app/admin/emails/actions";
import type { AudienceOption } from "@/lib/audience";

const input = "w-full rounded-lg border border-line-2 bg-bg px-3 py-2.5 text-[15px] text-fg focus:border-accent focus:outline-none";
const label = "font-mono text-[11px] uppercase tracking-[0.1em] text-dim";

function Status({ state }: { state: EmailActionState }) {
  if (!state) return null;
  return (
    <p role="status" className={`text-sm ${state.ok ? "text-ok" : "text-bad"}`}>
      {state.message}
    </p>
  );
}

export function BroadcastForm({ options, token, disabled }: { options: AudienceOption[]; token: string; disabled: boolean }) {
  const [sendState, sendAction, sending] = useActionState<EmailActionState, FormData>(sendBroadcast, null);
  const [testState, testAction, testing] = useActionState<EmailActionState, FormData>(sendBroadcastTest, null);
  const [audience, setAudience] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [review, setReview] = useState(false);

  const chosen = options.find((o) => o.key === audience);
  const groups = useMemo(() => {
    const m = new Map<string, AudienceOption[]>();
    for (const o of options) m.set(o.group, [...(m.get(o.group) ?? []), o]);
    return [...m.entries()];
  }, [options]);
  const ready = Boolean(chosen && chosen.count > 0 && subject.trim().length >= 3 && body.trim().length >= 10);

  if (sendState?.ok) {
    return (
      <div role="status" className="grid gap-4 rounded-2xl border border-ok/40 bg-ok/10 p-6">
        <p className="font-display text-2xl font-extrabold uppercase text-ok">Sent</p>
        <p className="text-sm text-fg">{sendState.message}</p>
        <div>
          <button type="button" onClick={() => window.location.reload()} className="rounded-full border border-line-2 px-5 py-2.5 text-sm font-semibold hover:border-fg">
            Write another
          </button>
        </div>
      </div>
    );
  }

  return (
    <form action={sendAction} className="grid gap-5">
      <input type="hidden" name="token" value={token} />
      <fieldset disabled={disabled || sending} className="grid gap-5 disabled:opacity-60">
        <div className={review ? "hidden" : "grid gap-5"}>
          <div className="grid gap-1.5">
            <label htmlFor="bc-audience" className={label}>Send to</label>
            <select id="bc-audience" name="audience" value={audience} onChange={(e) => setAudience(e.target.value)} className={input} required>
              <option value="">Choose a group…</option>
              {groups.map(([group, opts]) => (
                <optgroup key={group} label={group}>
                  {opts.map((o) => (
                    <option key={o.key} value={o.key} disabled={o.count === 0}>
                      {o.label} ({o.count})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {options.length === 0 && <span className="text-xs text-dim">Groups appear here once people have registered.</span>}
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="bc-subject" className={label}>Subject</label>
            <input id="bc-subject" name="subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} className={input} required />
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="bc-body" className={label}>Message</label>
            <textarea id="bc-body" name="body" value={body} onChange={(e) => setBody(e.target.value)} rows={12} maxLength={20000} className={`${input} leading-relaxed`} required />
            <span className="text-xs text-dim">
              Plain text. Leave a blank line between paragraphs; links become clickable. <code className="text-fg">{"{{firstName}}"}</code> and <code className="text-fg">{"{{name}}"}</code> become each person’s name.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!ready}
              onClick={() => setReview(true)}
              className="rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-2 disabled:opacity-50"
            >
              Review before sending
            </button>
            <button type="submit" formAction={testAction} formNoValidate disabled={testing || !subject || !body} className="rounded-full border border-line-2 px-5 py-2.5 text-sm font-semibold hover:border-fg disabled:opacity-50">
              {testing ? "Sending test…" : "Send me a test"}
            </button>
            <Status state={testState} />
          </div>
        </div>

        {review && chosen && (
          <div className="grid gap-5">
            <dl className="grid gap-3 rounded-xl border border-line-2 bg-bg p-5 text-sm">
              <div className="flex flex-wrap gap-2">
                <dt className={label}>To</dt>
                <dd className="text-fg">
                  {chosen.group} · {chosen.label} · <strong>{chosen.count} {chosen.count === 1 ? "person" : "people"}</strong>
                </dd>
              </div>
              <div className="flex flex-wrap gap-2">
                <dt className={label}>Subject</dt>
                <dd className="text-fg">{subject}</dd>
              </div>
              <div className="grid gap-2 border-t border-line pt-3">
                <dt className={label}>Message</dt>
                <dd className="whitespace-pre-line text-fg/90">{body}</dd>
              </div>
            </dl>
            <label className="flex items-start gap-3 text-sm text-fg">
              <input type="checkbox" name="confirm" value="yes" required className="mt-0.5 size-4 accent-[#d42b2f]" />
              <span>
                Yes, email this to {chosen.count} {chosen.count === 1 ? "person" : "people"} now. Each person gets their own copy; nobody sees the others’ addresses.
              </span>
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" className="rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-2 disabled:opacity-60">
                {sending ? `Sending to ${chosen.count}… keep this page open` : `Send to ${chosen.count}`}
              </button>
              <button type="button" onClick={() => setReview(false)} disabled={sending} className="rounded-full border border-line-2 px-5 py-2.5 text-sm font-semibold hover:border-fg">
                Back to editing
              </button>
            </div>
          </div>
        )}
      </fieldset>
      <Status state={sendState} />
    </form>
  );
}
