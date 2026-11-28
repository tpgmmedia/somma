"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { sendContactMessage, type ContactState } from "@/app/actions/contact";
import { CONTACT_SUBJECTS } from "@/lib/content";
import { ExtraFields } from "@/components/site/extra-fields";
import type { FormField } from "@/lib/form-fields";

const initial: ContactState = { status: "idle" };

export function ContactForm({ defaultSubject, fields = [] }: { defaultSubject?: string; fields?: FormField[] }) {
  const [state, action, pending] = useActionState(sendContactMessage, initial);
  const alertRef = useRef<HTMLDivElement>(null);
  const v = state.values ?? {};
  const err = state.fieldErrors ?? {};
  const subject = v.subject ?? (CONTACT_SUBJECTS.includes(defaultSubject as (typeof CONTACT_SUBJECTS)[number]) ? defaultSubject : "");

  useEffect(() => {
    if (state.status !== "idle") alertRef.current?.focus();
  }, [state]);

  if (state.status === "success") {
    return (
      <div className="success" ref={alertRef} tabIndex={-1} role="status">
        <span className="ico" style={{ fontSize: 40, color: "var(--accent)" }} aria-hidden="true">check</span>
        <h2>Message sent</h2>
        <p>{state.message}</p>
        <Link className="btn btn-ghost" href="/">Back to home</Link>
      </div>
    );
  }

  const inv = (k: keyof NonNullable<ContactState["fieldErrors"]>) => ({ "data-invalid": err[k] ? true : undefined });

  return (
    <form className="form" action={action} noValidate>
      {state.status === "error" && state.message && (
        <div className="form-alert" ref={alertRef} tabIndex={-1} role="alert">{state.message}</div>
      )}
      <div className="form-row">
        <div className="field" {...inv("name")}>
          <label htmlFor="c-name">Name</label>
          <input className="input" id="c-name" name="name" autoComplete="name" defaultValue={v.name} required aria-describedby={err.name ? "c-name-error" : undefined} />
          {err.name && <span className="field-error" id="c-name-error">{err.name}</span>}
        </div>
        <div className="field" {...inv("email")}>
          <label htmlFor="c-email">Email</label>
          <input className="input" id="c-email" name="email" type="email" inputMode="email" autoComplete="email" defaultValue={v.email} required aria-describedby={err.email ? "c-email-error" : undefined} />
          {err.email && <span className="field-error" id="c-email-error">{err.email}</span>}
        </div>
      </div>
      <div className="form-row">
        <div className="field" {...inv("subject")}>
          <label htmlFor="c-subject">What is it about?</label>
          <select className="select" id="c-subject" name="subject" defaultValue={subject} required aria-describedby={err.subject ? "c-subject-error" : undefined}>
            <option value="" disabled>Choose a topic</option>
            {CONTACT_SUBJECTS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          {err.subject && <span className="field-error" id="c-subject-error">{err.subject}</span>}
        </div>
        <div className="field" {...inv("phone")}>
          <label htmlFor="c-phone">Phone or WhatsApp <span className="opt">(optional)</span></label>
          <input className="input" id="c-phone" name="phone" type="tel" autoComplete="tel" defaultValue={v.phone} />
          {err.phone && <span className="field-error">{err.phone}</span>}
        </div>
      </div>
      <div className="field" {...inv("message")}>
        <label htmlFor="c-message">Message</label>
        <textarea className="textarea" id="c-message" name="message" defaultValue={v.message} required style={{ minHeight: 180 }} aria-describedby={err.message ? "c-message-error" : undefined} />
        {err.message && <span className="field-error" id="c-message-error">{err.message}</span>}
      </div>
      <ExtraFields fields={fields} errors={err} values={state.answers} idPrefix="c" />
      <div className="hp" aria-hidden="true">
        <label htmlFor="c-company">Company</label>
        <input id="c-company" name="company" tabIndex={-1} autoComplete="off" />
      </div>
      <div>
        <button className="btn btn-primary btn-lg" type="submit" disabled={pending} data-magnetic>
          {pending ? "Sending…" : "Send message"}
          {!pending && <span className="ico" aria-hidden="true">arrow_forward</span>}
        </button>
        <p className="help" style={{ marginTop: 14 }}>
          We use your details only to reply. See our <Link href="/privacy" style={{ textDecoration: "underline" }}>privacy notice</Link>.
        </p>
      </div>
    </form>
  );
}
