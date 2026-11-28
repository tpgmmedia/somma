"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { registerForEvent, type EventRegisterState } from "@/app/actions/event-register";
import { SITE } from "@/lib/content";
import { ExtraFields } from "@/components/site/extra-fields";
import type { FormField } from "@/lib/form-fields";

const initial: EventRegisterState = { status: "idle" };

export function EventRegisterForm({ eventId, feeText, paymentsEnabled, fields = [] }: { eventId: string; feeText: string | null; paymentsEnabled: boolean; fields?: FormField[] }) {
  const [state, action, pending] = useActionState(registerForEvent, initial);
  const ref = useRef<HTMLDivElement>(null);
  const v = state.values ?? {};
  const err = state.fieldErrors ?? {};

  useEffect(() => {
    if (state.status === "redirect" && state.url) return void window.location.assign(state.url);
    if (state.status !== "idle") ref.current?.focus();
  }, [state]);

  if (state.status === "redirect") {
    return (
      <div className="success" role="status" ref={ref} tabIndex={-1}>
        <h2>Almost there</h2>
        <p>{state.message}</p>
        <p className="help">If nothing happens, <a href={state.url} style={{ textDecoration: "underline" }}>continue to payment</a>.</p>
      </div>
    );
  }
  if (state.status === "success") {
    return (
      <div className="success" role="status" ref={ref} tabIndex={-1}>
        <span className="ico" style={{ fontSize: 40, color: "var(--gold)" }} aria-hidden="true">check</span>
        <h2>You are in</h2>
        <p>{state.message}</p>
        {state.joinDetails && (
          <div className="join-details">
            <span>How to join</span>
            <p>{state.joinDetails}</p>
          </div>
        )}
        <Link className="btn btn-ghost" href="/events">More events</Link>
      </div>
    );
  }

  const inv = (k: keyof NonNullable<EventRegisterState["fieldErrors"]>) => ({ "data-invalid": err[k] ? true : undefined });

  return (
    <form className="form" action={action} noValidate>
      <input type="hidden" name="eventId" value={eventId} />
      {state.status === "error" && state.message && (
        <div className="form-alert" ref={ref} tabIndex={-1} role="alert">{state.message}</div>
      )}
      <div className="form-row">
        <div className="field" {...inv("fullName")}>
          <label htmlFor="e-name">Full name</label>
          <input className="input" id="e-name" name="fullName" autoComplete="name" defaultValue={v.fullName} required aria-describedby={err.fullName ? "e-name-error" : undefined} />
          {err.fullName && <span className="field-error" id="e-name-error">{err.fullName}</span>}
        </div>
        <div className="field" {...inv("email")}>
          <label htmlFor="e-email">Email</label>
          <input className="input" id="e-email" name="email" type="email" inputMode="email" autoComplete="email" defaultValue={v.email} required aria-describedby={err.email ? "e-email-error" : undefined} />
          {err.email && <span className="field-error" id="e-email-error">{err.email}</span>}
        </div>
      </div>
      <div className="form-row">
        <div className="field" {...inv("phone")}>
          <label htmlFor="e-phone">Phone or WhatsApp</label>
          <input className="input" id="e-phone" name="phone" type="tel" autoComplete="tel" defaultValue={v.phone} required aria-describedby={err.phone ? "e-phone-error" : undefined} />
          {err.phone && <span className="field-error" id="e-phone-error">{err.phone}</span>}
        </div>
        <div className="field" {...inv("church")}>
          <label htmlFor="e-church">Church or ministry</label>
          <input className="input" id="e-church" name="church" defaultValue={v.church} required aria-describedby={err.church ? "e-church-error" : undefined} />
          {err.church && <span className="field-error" id="e-church-error">{err.church}</span>}
        </div>
      </div>
      <ExtraFields fields={fields} errors={err} values={state.answers} idPrefix="e" />
      <div className="hp" aria-hidden="true">
        <label htmlFor="e-company">Company</label>
        <input id="e-company" name="company" tabIndex={-1} autoComplete="off" />
      </div>
      <div>
        <button className="btn btn-primary btn-lg" type="submit" disabled={pending} data-magnetic>
          {pending ? "Sending…" : feeText && paymentsEnabled ? `Register and pay ${feeText}` : "Register"}
          {!pending && <span className="ico" aria-hidden="true">arrow_forward</span>}
        </button>
        <p className="help" style={{ marginTop: 14 }}>
          {feeText ? (paymentsEnabled ? "Payment is handled securely by Flutterwave. " : "The SOMMA team will contact you about payment. ") : ""}
          See our <Link href="/privacy" style={{ textDecoration: "underline" }}>privacy notice</Link>. Questions? Email{" "}
          <a href={`mailto:${SITE.admissionsEmail}`} style={{ textDecoration: "underline" }}>{SITE.admissionsEmail}</a>.
        </p>
      </div>
    </form>
  );
}
