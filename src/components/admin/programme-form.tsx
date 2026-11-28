"use client";

import { useActionState, useState } from "react";
import { createProgramme, deleteProgramme, updateProgramme, type ProgrammeFormState } from "@/app/admin/actions";
import { FormFieldsEditor } from "@/components/admin/form-fields-editor";
import { parseFields } from "@/lib/form-fields";
import { CURRENCIES } from "@/lib/money";

export type ProgrammeValues = {
  id?: string;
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
  description: string;
  coverUrl: string | null; // display URL of the saved image
  published: boolean;
};

const input = "w-full rounded-lg border border-line-2 bg-bg px-3 py-2.5 text-[15px] text-fg focus:border-accent focus:outline-none";
const label = "font-mono text-[11px] uppercase tracking-[0.1em] text-dim";
const help = "text-xs text-dim";

/**
 * Edit a programme, or create one (no id). The three original programmes have
 * hand-built pages, so the page text and image fields only show for others.
 */
export function ProgrammeForm({
  p,
  builtIn = false,
  storage = false,
  registrations = 0,
}: {
  p: ProgrammeValues;
  builtIn?: boolean;
  storage?: boolean;
  registrations?: number;
}) {
  const creating = !p.id;
  const [state, action, pending] = useActionState<ProgrammeFormState, FormData>(creating ? createProgramme : updateProgramme, null);
  const [preview, setPreview] = useState<string | null>(p.coverUrl);
  const id = (k: string) => `${p.slug || "new"}-${k}`;

  return (
    <form action={action} id={p.slug || undefined} className="grid scroll-mt-24 gap-5 rounded-2xl border border-line bg-surface p-6">
      {p.id && <input type="hidden" name="id" value={p.id} />}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-display text-3xl leading-none font-extrabold uppercase">{creating ? "New programme" : p.name}</div>
          {!creating && (
            <a href={`/programmes/${p.slug}`} target="_blank" rel="noopener" className="mt-1 inline-block font-mono text-xs text-dim hover:text-fg">
              /programmes/{p.slug}
            </a>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <label htmlFor={id("published")} className="flex cursor-pointer items-center gap-3 rounded-full border border-line-2 px-4 py-2">
            <input id={id("published")} type="checkbox" name="published" defaultChecked={p.published} className="size-4 accent-[#d42b2f]" />
            <span className="text-sm font-medium">Show on website</span>
          </label>
          <label htmlFor={id("open")} className="flex cursor-pointer items-center gap-3 rounded-full border border-line-2 px-4 py-2">
            <input id={id("open")} type="checkbox" name="registrationOpen" defaultChecked={p.registrationOpen} className="size-4 accent-[#d42b2f]" />
            <span className="text-sm font-medium">Registration open</span>
          </label>
        </div>
      </div>
      {!p.published && !creating && (
        <p className="rounded-xl border border-warn/40 bg-warn/10 px-4 py-2.5 text-sm text-warn">Hidden: this programme is not on the public site and nobody can register for it.</p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="grid gap-1.5">
          <label htmlFor={id("name")} className={label}>Name</label>
          <input id={id("name")} name="name" defaultValue={p.name} className={input} required maxLength={80} placeholder="e.g. School of Missions" />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor={id("tagline")} className={label}>Tagline</label>
          <input id={id("tagline")} name="tagline" defaultValue={p.tagline} className={input} required maxLength={140} placeholder="One short line" />
        </div>
      </div>
      {creating && (
        <div className="grid gap-1.5">
          <label htmlFor={id("slug")} className={label}>Web address <span className="normal-case tracking-normal">(optional)</span></label>
          <input id={id("slug")} name="slug" className={input} maxLength={80} placeholder="Made from the name, e.g. school-of-missions" />
          <span className={help}>The page will be at /programmes/&hellip; It cannot be changed later, so links you share keep working.</span>
        </div>
      )}
      <div className="grid gap-1.5">
        <label htmlFor={id("summary")} className={label}>Summary</label>
        <textarea id={id("summary")} name="summary" defaultValue={p.summary} rows={3} className={input} required maxLength={600} />
        <span className={help}>One or two sentences, shown on programme cards and at the top of the page.</span>
      </div>

      {!builtIn && (
        <div className="grid gap-5 rounded-2xl border border-line p-5">
          <div className="font-display text-xl font-extrabold uppercase">Page</div>
          <div className="grid gap-1.5">
            <label htmlFor={id("description")} className={label}>About this programme</label>
            <textarea id={id("description")} name="description" defaultValue={p.description} rows={8} maxLength={8000} className={input} placeholder="What it is, who it is for, what people will learn. Leave a blank line between paragraphs." />
          </div>
          <div className="grid gap-5 md:grid-cols-[160px_1fr]">
            <div className="grid aspect-[4/5] place-items-center overflow-hidden rounded-xl border border-dashed border-line-2 bg-bg">
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="Image preview" className="h-full w-full object-cover" />
              ) : (
                <span className="px-3 text-center text-xs text-dim">No image yet</span>
              )}
            </div>
            <div className="grid content-start gap-4">
              {storage ? (
                <div className="grid gap-1.5">
                  <label htmlFor={id("cover")} className={label}>Flyer or image (optional)</label>
                  <input
                    id={id("cover")}
                    name="cover"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-raise file:px-4 file:py-2 file:text-sm file:font-semibold file:text-fg"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setPreview(URL.createObjectURL(f));
                    }}
                  />
                  <span className={help}>JPG, PNG or WebP, up to 8 MB. Shown beside the text on the programme page.</span>
                </div>
              ) : (
                <p className={help}>Image upload needs Neon storage settings. You can paste an image link instead.</p>
              )}
              <div className="grid gap-1.5">
                <label htmlFor={id("cover-url")} className={label}>Or image link</label>
                <input id={id("cover-url")} name="coverUrl" className={input} placeholder="https://…" />
              </div>
              {p.coverUrl && (
                <label className="flex items-center gap-2 text-sm text-muted">
                  <input type="checkbox" name="removeCover" className="size-4 accent-[#d42b2f]" /> Remove the current image
                </label>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <div className="grid gap-1.5">
          <label htmlFor={id("duration")} className={label}>Duration</label>
          <input id={id("duration")} name="duration" defaultValue={p.duration} className={input} required maxLength={60} placeholder="e.g. Six weeks" />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor={id("schedule")} className={label}>Schedule</label>
          <input id={id("schedule")} name="schedule" defaultValue={p.schedule} className={input} required maxLength={80} placeholder="e.g. March to April" />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor={id("format")} className={label}>Format / venue</label>
          <input id={id("format")} name="format" defaultValue={p.format} className={input} required maxLength={60} placeholder="e.g. Online" />
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-[1fr_160px]">
        <div className="grid gap-1.5">
          <label htmlFor={id("fee")} className={label}>Registration fee</label>
          <input id={id("fee")} name="fee" inputMode="decimal" defaultValue={String(p.feeKobo / 100)} className={input} required />
          <span className={help}>In full currency units, e.g. 5000 for ₦5,000. Use 0 for a free programme (no payment step).</span>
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
        <input id={id("note")} name="registrationNote" defaultValue={p.registrationNote} className={input} required maxLength={140} placeholder="e.g. Registration opens in March" />
        <span className={help}>Shown on the site when registration is closed, e.g. &ldquo;Registration opens February 2027&rdquo;.</span>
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
          {pending ? "Saving…" : creating ? "Create programme" : "Save changes"}
        </button>
        {state && (
          <span role="status" className={`text-sm ${state.ok ? "text-ok" : "text-bad"}`}>
            {state.message}
          </span>
        )}
      </div>

      {!creating && !builtIn && (
        <details className="rounded-xl border border-bad/30 p-4">
          <summary className="cursor-pointer text-sm font-semibold text-bad">Delete this programme</summary>
          {registrations > 0 ? (
            <p className="mt-3 text-sm text-muted">
              {registrations} {registrations === 1 ? "person has" : "people have"} registered, so it cannot be deleted. Untick &ldquo;Show on website&rdquo; and save to hide it instead.
            </p>
          ) : (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm text-muted">
                <input type="checkbox" name="confirm" className="size-4 accent-[#d42b2f]" /> Yes, delete {p.name} permanently
              </label>
              <button type="submit" formAction={deleteProgramme} formNoValidate className="rounded-full bg-bad px-4 py-2 text-sm font-semibold text-bg">
                Delete
              </button>
            </div>
          )}
        </details>
      )}
    </form>
  );
}
