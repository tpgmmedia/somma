"use client";

import { useActionState } from "react";
import { updateProgramme, type ProgrammeFormState } from "@/app/admin/actions";
import { FormFieldsEditor } from "@/components/admin/form-fields-editor";
import { parseFields } from "@/lib/form-fields";
import { CURRENCIES } from "@/lib/money";

type Programme = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  summary: string;
  format: string;
  duration: string;
  schedule: string;
  registrationOpen: boolean;
  registrationNote: string;
  feeKobo: number;
  currency: string;
  formFields: unknown;
};

const input = "w-full rounded-lg border border-line-2 bg-bg px-3 py-2.5 text-[15px] text-fg focus:border-accent focus:outline-none";
const label = "font-mono text-[11px] uppercase tracking-[0.1em] text-dim";

export function ProgrammeForm({ p }: { p: Programme }) {
  const [state, action, pending] = useActionState<ProgrammeFormState, FormData>(updateProgramme, null);
  const id = (k: string) => `${p.slug}-${k}`;

  return (
    <form action={action} className="grid gap-5 rounded-2xl border border-line bg-surface p-6">
      <input type="hidden" name="id" value={p.id} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-display text-3xl leading-none font-extrabold uppercase">{p.name}</div>
          <a href={`/programmes/${p.slug}`} target="_blank" rel="noopener" className="mt-1 inline-block font-mono text-xs text-dim hover:text-fg">
            /programmes/{p.slug}
          </a>
        </div>
        <label htmlFor={id("open")} className="flex cursor-pointer items-center gap-3 rounded-full border border-line-2 px-4 py-2">
          <input id={id("open")} type="checkbox" name="registrationOpen" defaultChecked={p.registrationOpen} className="size-4 accent-[#d42b2f]" />
          <span className="text-sm font-medium">Registration open</span>
        </label>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="grid gap-1.5">
          <label htmlFor={id("name")} className={label}>Name</label>
          <input id={id("name")} name="name" defaultValue={p.name} className={input} required />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor={id("tagline")} className={label}>Tagline</label>
          <input id={id("tagline")} name="tagline" defaultValue={p.tagline} className={input} required />
        </div>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor={id("summary")} className={label}>Summary</label>
        <textarea id={id("summary")} name="summary" defaultValue={p.summary} rows={3} className={input} required />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="grid gap-1.5">
          <label htmlFor={id("duration")} className={label}>Duration</label>
          <input id={id("duration")} name="duration" defaultValue={p.duration} className={input} required />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor={id("schedule")} className={label}>Schedule</label>
          <input id={id("schedule")} name="schedule" defaultValue={p.schedule} className={input} required />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor={id("format")} className={label}>Format / venue</label>
          <input id={id("format")} name="format" defaultValue={p.format} className={input} required />
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-[1fr_160px]">
        <div className="grid gap-1.5">
          <label htmlFor={id("fee")} className={label}>Registration fee</label>
          <input id={id("fee")} name="fee" inputMode="decimal" defaultValue={String(p.feeKobo / 100)} className={input} required />
          <span className="text-xs text-dim">In full currency units, e.g. 5000 for ₦5,000. Use 0 for a free programme (no payment step).</span>
        </div>
        <div className="grid gap-1.5">
          <label htmlFor={id("currency")} className={label}>Currency</label>
          <select id={id("currency")} name="currency" defaultValue={p.currency} className={input}>
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor={id("note")} className={label}>Message while registration is closed</label>
        <input id={id("note")} name="registrationNote" defaultValue={p.registrationNote} className={input} required />
        <span className="text-xs text-dim">Shown on the site when registration is closed, e.g. &ldquo;Registration opens February 2027&rdquo;.</span>
      </div>

      <div className="rounded-2xl border border-line p-5">
        <FormFieldsEditor
          name="formFields"
          initial={parseFields(p.formFields)}
          intro="Asked on the registration form for this programme, after the standard questions (name, email, phone, country, church, why they want to join)."
        />
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-line pt-5">
        <button type="submit" disabled={pending} className="rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-2 disabled:opacity-60">
          {pending ? "Saving…" : "Save changes"}
        </button>
        {state && (
          <span role="status" className={`text-sm ${state.ok ? "text-ok" : "text-bad"}`}>
            {state.message}
          </span>
        )}
      </div>
    </form>
  );
}
