"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { registerForProgramme, type RegisterState } from "@/app/actions/register";
import { formatMoney } from "@/lib/money";
import { SITE } from "@/lib/content";
import { ExtraFields } from "@/components/site/extra-fields";
import type { FormField } from "@/lib/form-fields";

type Option = { slug: string; name: string; duration: string; format: string; feeKobo: number; currency: string; formFields: FormField[] };

const initial: RegisterState = { status: "idle" };

export function RegisterForm({ programmes, selected, paymentsEnabled }: { programmes: Option[]; selected?: string; paymentsEnabled: boolean }) {
  const [state, action, pending] = useActionState(registerForProgramme, initial);
  const alertRef = useRef<HTMLDivElement>(null);
  const v = state.values ?? {};
  const err = state.fieldErrors ?? {};
  const initialSlug = v.programme ?? (programmes.some((p) => p.slug === selected) ? selected : programmes.length === 1 ? programmes[0].slug : "") ?? "";
  const [slug, setSlug] = useState(initialSlug);
  const chosen = programmes.find((p) => p.slug === slug);
  const pays = Boolean(chosen && chosen.feeKobo > 0);

  useEffect(() => {
    if (state.status === "redirect" && state.url) {
      window.location.assign(state.url);
      return;
    }
    if (state.status !== "idle") alertRef.current?.focus();
  }, [state]);

  if (state.status === "redirect") {
    return (
      <div className="success" role="status" ref={alertRef} tabIndex={-1}>
        <h2>Almost there</h2>
        <p>{state.message ?? "Taking you to secure payment…"}</p>
        <p className="help">If nothing happens, <a href={state.url} style={{ textDecoration: "underline" }}>continue to payment</a>.</p>
      </div>
    );
  }

  if (state.status === "success") {
    return (
      <div className="success" ref={alertRef} tabIndex={-1} role="status">
        <span className="ico" style={{ fontSize: 40, color: "var(--gold)" }} aria-hidden="true">check</span>
        <h2>Registration received</h2>
        <p>{state.message}</p>
        <Link className="btn btn-ghost" href="/">Back to home</Link>
      </div>
    );
  }

  const field = (name: keyof NonNullable<RegisterState["fieldErrors"]>) => ({ "data-invalid": err[name] ? true : undefined });

  return (
    <form className="form" action={action} noValidate>
      {state.status === "error" && state.message && (
        <div className="form-alert" ref={alertRef} tabIndex={-1} role="alert">{state.message}</div>
      )}

      <div className="field" {...field("programme")}>
        <label htmlFor="programme">Programme</label>
        <select
          className="select"
          id="programme"
          name="programme"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          required
          aria-describedby={err.programme ? "programme-error" : "programme-fee"}
        >
          <option value="" disabled>Choose a programme</option>
          {programmes.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.name} ({p.duration}, {p.format.toLowerCase()})
            </option>
          ))}
        </select>
        {err.programme && <span className="field-error" id="programme-error">{err.programme}</span>}
        {chosen && (
          <div className="fee-note" id="programme-fee">
            {pays ? (
              <>
                <span>Registration fee</span>
                <b>{formatMoney(chosen.feeKobo, chosen.currency)}</b>
                <small>{paymentsEnabled ? "Paid securely online with Flutterwave after you submit." : "The SOMMA team will contact you about payment."}</small>
              </>
            ) : (
              <>
                <span>Registration fee</span>
                <b>Free</b>
              </>
            )}
          </div>
        )}
      </div>

      <div className="form-row">
        <div className="field" {...field("fullName")}>
          <label htmlFor="fullName">Full name</label>
          <input className="input" id="fullName" name="fullName" autoComplete="name" defaultValue={v.fullName} required aria-describedby={err.fullName ? "fullName-error" : undefined} />
          {err.fullName && <span className="field-error" id="fullName-error">{err.fullName}</span>}
        </div>
        <div className="field" {...field("email")}>
          <label htmlFor="email">Email</label>
          <input className="input" id="email" name="email" type="email" autoComplete="email" inputMode="email" defaultValue={v.email} required aria-describedby={err.email ? "email-error" : undefined} />
          {err.email && <span className="field-error" id="email-error">{err.email}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="field" {...field("phone")}>
          <label htmlFor="phone">Phone or WhatsApp</label>
          <input className="input" id="phone" name="phone" type="tel" autoComplete="tel" defaultValue={v.phone} required aria-describedby={err.phone ? "phone-error" : undefined} />
          {err.phone && <span className="field-error" id="phone-error">{err.phone}</span>}
        </div>
        <div className="field" {...field("country")}>
          <label htmlFor="country">Country</label>
          <input className="input" id="country" name="country" autoComplete="country-name" defaultValue={v.country} required aria-describedby={err.country ? "country-error" : undefined} />
          {err.country && <span className="field-error" id="country-error">{err.country}</span>}
        </div>
      </div>

      <div className="field" {...field("church")}>
        <label htmlFor="church">Church or ministry</label>
        <input className="input" id="church" name="church" defaultValue={v.church} required aria-describedby={err.church ? "church-error" : undefined} />
        {err.church && <span className="field-error" id="church-error">{err.church}</span>}
      </div>

      <div className="field" {...field("motivation")}>
        <label htmlFor="motivation">Why do you want to join?</label>
        <textarea className="textarea" id="motivation" name="motivation" defaultValue={v.motivation} required minLength={10} aria-describedby={err.motivation ? "motivation-error" : undefined} />
        {err.motivation && <span className="field-error" id="motivation-error">{err.motivation}</span>}
      </div>

      {chosen && <ExtraFields key={chosen.slug} fields={chosen.formFields} errors={err} values={state.answers} idPrefix={`r-${chosen.slug}`} />}

      <div className="field" {...field("commit")}>
        <label className="check" htmlFor="commit" style={{ textTransform: "none", letterSpacing: 0, font: "inherit" }}>
          <input type="checkbox" id="commit" name="commit" defaultChecked={v.commit === "on"} required aria-describedby={err.commit ? "commit-error" : undefined} />
          <span>I will take part in every phase of the school: attending classes, taking tests, the practical project and group work.</span>
        </label>
        {err.commit && <span className="field-error" id="commit-error">{err.commit}</span>}
      </div>

      <div className="hp" aria-hidden="true">
        <label htmlFor="company">Company</label>
        <input id="company" name="company" tabIndex={-1} autoComplete="off" />
      </div>

      <div>
        <button className="btn btn-primary btn-lg" type="submit" disabled={pending} data-magnetic>
          {pending ? "Sending…" : pays && paymentsEnabled ? `Register and pay ${formatMoney(chosen!.feeKobo, chosen!.currency)}` : "Register"}
          {!pending && <span className="ico" aria-hidden="true">arrow_forward</span>}
        </button>
        <p className="help" style={{ marginTop: 14 }}>
          We only use your details to contact you about SOMMA programmes. See our <Link href="/privacy" style={{ textDecoration: "underline" }}>privacy notice</Link>. Questions about registering? Email{" "}
          <a href={`mailto:${SITE.admissionsEmail}`} style={{ textDecoration: "underline" }}>{SITE.admissionsEmail}</a>.
        </p>
      </div>
    </form>
  );
}
