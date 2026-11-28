"use client";

import { useActionState, useState } from "react";
import { saveEvent, type EventFormState } from "@/app/admin/events/actions";
import { CURRENCIES } from "@/lib/money";
import { FormFieldsEditor } from "@/components/admin/form-fields-editor";
import type { FormField } from "@/lib/form-fields";

export type SpeakerRow = { name: string; role: string; photo: string | null; photoUrl: string | null };

export type EventFormValues = {
  id?: string;
  title: string;
  slug: string;
  tagline: string;
  description: string;
  starts: string; // datetime-local in the event's time zone
  ends: string;
  timezone: string;
  location: string;
  joinDetails: string;
  fee: string;
  currency: string;
  capacity: string;
  registrationOpen: boolean;
  published: boolean;
  speakers: SpeakerRow[];
  coverImage: string | null; // display URL
  formFields: FormField[];
};

const input = "w-full rounded-lg border border-line-2 bg-bg px-3 py-2.5 text-[15px] text-fg focus:border-accent focus:outline-none";
const label = "font-mono text-[11px] uppercase tracking-[0.1em] text-dim";
const help = "text-xs text-dim";

export function EventForm({ v, timezones, storage }: { v: EventFormValues; timezones: readonly string[]; storage: boolean }) {
  const [state, action, pending] = useActionState<EventFormState, FormData>(saveEvent, null);
  const [preview, setPreview] = useState<string | null>(v.coverImage);

  return (
    <form action={action} className="grid gap-6">
      {v.id && <input type="hidden" name="id" value={v.id} />}

      <section className="grid gap-5 rounded-2xl border border-line bg-surface p-6">
        <h2 className="font-display text-2xl font-extrabold uppercase">Basics</h2>
        <div className="grid gap-1.5">
          <label htmlFor="ev-title" className={label}>Title</label>
          <input id="ev-title" name="title" defaultValue={v.title} className={input} required placeholder="e.g. School of Apologetics 2027" />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-1.5">
            <label htmlFor="ev-tagline" className={label}>Tagline</label>
            <input id="ev-tagline" name="tagline" defaultValue={v.tagline} className={input} placeholder="One line under the title" />
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="ev-slug" className={label}>Link</label>
            <div className="flex items-center rounded-lg border border-line-2 bg-bg focus-within:border-accent">
              <span className="pl-3 font-mono text-xs text-dim">/events/</span>
              <input id="ev-slug" name="slug" defaultValue={v.slug} className="w-full bg-transparent px-1 py-2.5 text-[15px] text-fg focus:outline-none" placeholder="made from the title" />
            </div>
          </div>
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="ev-desc" className={label}>Description</label>
          <textarea id="ev-desc" name="description" defaultValue={v.description} rows={7} className={input} placeholder="What the event is about. Leave a blank line between paragraphs." />
        </div>
      </section>

      <section className="grid gap-5 rounded-2xl border border-line bg-surface p-6">
        <h2 className="font-display text-2xl font-extrabold uppercase">When and where</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="grid gap-1.5">
            <label htmlFor="ev-starts" className={label}>Starts</label>
            <input id="ev-starts" name="starts" type="datetime-local" defaultValue={v.starts} className={input} required />
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="ev-ends" className={label}>Ends <span className="normal-case tracking-normal">(optional)</span></label>
            <input id="ev-ends" name="ends" type="datetime-local" defaultValue={v.ends} className={input} />
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="ev-tz" className={label}>Time zone</label>
            <select id="ev-tz" name="timezone" defaultValue={v.timezone} className={input}>
              {timezones.map((t) => (
                <option key={t} value={t}>{t.replace("_", " ")}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="ev-loc" className={label}>Location</label>
          <input id="ev-loc" name="location" defaultValue={v.location} className={input} required placeholder="Online, or a venue address" />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="ev-join" className={label}>Joining details <span className="normal-case tracking-normal">(private)</span></label>
          <textarea id="ev-join" name="joinDetails" defaultValue={v.joinDetails} rows={3} className={input} placeholder="Zoom or YouTube link, venue directions, WhatsApp group…" />
          <span className={help}>Shown only to people after they register (and pay, for paid events). Never on the public page.</span>
        </div>
      </section>

      <section className="grid gap-5 rounded-2xl border border-line bg-surface p-6">
        <h2 className="font-display text-2xl font-extrabold uppercase">Flyer</h2>
        <div className="grid gap-5 md:grid-cols-[200px_1fr]">
          <div className="grid aspect-[4/5] place-items-center overflow-hidden rounded-xl border border-dashed border-line-2 bg-bg">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Flyer preview" className="h-full w-full object-cover" />
            ) : (
              <span className="px-4 text-center text-xs text-dim">No flyer yet</span>
            )}
          </div>
          <div className="grid content-start gap-4">
            {storage ? (
              <div className="grid gap-1.5">
                <label htmlFor="ev-cover" className={label}>Upload image</label>
                <input
                  id="ev-cover"
                  name="cover"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-raise file:px-4 file:py-2 file:text-sm file:font-semibold file:text-fg"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setPreview(URL.createObjectURL(f));
                  }}
                />
                <span className={help}>JPG, PNG or WebP, up to 8 MB. A portrait flyer (4:5) looks best. Stored in your Neon storage.</span>
              </div>
            ) : (
              <p className={help}>Image upload needs Neon storage settings in .env.local. You can paste an image link instead.</p>
            )}
            <div className="grid gap-1.5">
              <label htmlFor="ev-cover-url" className={label}>Or image link</label>
              <input id="ev-cover-url" name="coverUrl" className={input} placeholder="https://…" />
            </div>
            {v.coverImage && (
              <label className="flex items-center gap-2 text-sm text-muted">
                <input type="checkbox" name="removeCover" className="size-4 accent-[#d42b2f]" /> Remove the current flyer
              </label>
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-5 rounded-2xl border border-line bg-surface p-6">
        <h2 className="font-display text-2xl font-extrabold uppercase">Registration</h2>
        <div className="grid gap-4 md:grid-cols-[1fr_140px_1fr]">
          <div className="grid gap-1.5">
            <label htmlFor="ev-fee" className={label}>Fee</label>
            <input id="ev-fee" name="fee" inputMode="decimal" defaultValue={v.fee} className={input} required />
            <span className={help}>e.g. 5000 for ₦5,000. Use 0 for a free event.</span>
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="ev-cur" className={label}>Currency</label>
            <select id="ev-cur" name="currency" defaultValue={v.currency} className={input}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="ev-cap" className={label}>Seats <span className="normal-case tracking-normal">(optional)</span></label>
            <input id="ev-cap" name="capacity" inputMode="numeric" defaultValue={v.capacity} className={input} placeholder="No limit" />
          </div>
        </div>
        <SpeakersEditor initial={v.speakers} storage={storage} />
        <div className="rounded-2xl border border-line p-5">
          <FormFieldsEditor
            name="formFields"
            initial={v.formFields}
            intro="Asked on this event's registration form after the standard questions (name, email, phone, church or ministry)."
          />
        </div>
        <div className="flex flex-wrap gap-3">
          <label className="flex cursor-pointer items-center gap-3 rounded-full border border-line-2 px-4 py-2">
            <input type="checkbox" name="registrationOpen" defaultChecked={v.registrationOpen} className="size-4 accent-[#d42b2f]" />
            <span className="text-sm font-medium">Registration open</span>
          </label>
          <label className="flex cursor-pointer items-center gap-3 rounded-full border border-line-2 px-4 py-2">
            <input type="checkbox" name="published" defaultChecked={v.published} className="size-4 accent-[#d42b2f]" />
            <span className="text-sm font-medium">Published (visible on the site)</span>
          </label>
        </div>
      </section>

      <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center gap-4 border-t border-line bg-bg/90 px-1 py-4 backdrop-blur">
        <button type="submit" disabled={pending} className="rounded-full bg-accent px-6 py-3 text-sm font-semibold text-on-accent hover:bg-accent-2 disabled:opacity-60">
          {pending ? "Saving…" : v.id ? "Save changes" : "Create event"}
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

type Row = SpeakerRow & { uid: number; preview: string | null; remove: boolean };

/** One row per speaker: name, title and an optional photo. */
function SpeakersEditor({ initial, storage }: { initial: SpeakerRow[]; storage: boolean }) {
  const [rows, setRows] = useState<Row[]>(() => initial.map((s, i) => ({ ...s, uid: i, preview: s.photoUrl, remove: false })));
  const [next, setNext] = useState(initial.length);
  const add = () => {
    if (rows.length >= 20) return;
    setRows((r) => [...r, { name: "", role: "", photo: null, photoUrl: null, uid: next, preview: null, remove: false }]);
    setNext((n) => n + 1);
  };
  const update = (uid: number, patch: Partial<Row>) => setRows((r) => r.map((x) => (x.uid === uid ? { ...x, ...patch } : x)));

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between">
        <span className={label}>Speakers</span>
        <button type="button" onClick={add} className="rounded-full border border-line-2 px-4 py-1.5 text-sm font-medium hover:border-fg">+ Add speaker</button>
      </div>
      <input type="hidden" name="speaker_count" value={rows.length} />
      {rows.length === 0 && <p className={help}>No speakers yet. Add the people leading this event.</p>}
      {rows.map((row, i) => (
        <div key={row.uid} className="grid gap-3 rounded-xl border border-line-2 bg-bg p-3 md:grid-cols-[72px_1fr_1fr_auto] md:items-center">
          <div className="grid size-[72px] place-items-center overflow-hidden rounded-full border border-line-2 bg-raise">
            {row.preview && !row.remove ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={row.preview} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="text-[10px] text-dim">No photo</span>
            )}
          </div>
          <input name={`speaker_name_${i}`} defaultValue={row.name} placeholder="Name" aria-label={`Speaker ${i + 1} name`} className={input} />
          <input name={`speaker_role_${i}`} defaultValue={row.role} placeholder="Title, e.g. Provost, SOMMA" aria-label={`Speaker ${i + 1} title`} className={input} />
          <button type="button" onClick={() => setRows((r) => r.filter((x) => x.uid !== row.uid))} className="justify-self-start rounded-full border border-bad/40 px-3 py-1.5 text-xs font-medium text-bad hover:bg-bad/10">
            Remove
          </button>
          <input type="hidden" name={`speaker_photo_${i}`} value={row.photo ?? ""} />
          <div className="flex flex-wrap items-center gap-3 md:col-span-4 md:pl-[84px]">
            {storage ? (
              <input
                name={`speaker_file_${i}`}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label={`Speaker ${i + 1} photo`}
                className="text-xs text-muted file:mr-3 file:rounded-full file:border-0 file:bg-raise file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-fg"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) update(row.uid, { preview: URL.createObjectURL(f), remove: false });
                }}
              />
            ) : (
              <span className={help}>Photo uploads need Neon storage settings.</span>
            )}
            {row.photo && (
              <label className="flex items-center gap-2 text-xs text-muted">
                <input type="checkbox" name={`speaker_remove_${i}`} checked={row.remove} onChange={(e) => update(row.uid, { remove: e.target.checked })} className="size-4 accent-[#d42b2f]" />
                Remove photo
              </label>
            )}
          </div>
        </div>
      ))}
      <p className={help}>Square photos look best (they are shown in a circle). JPG, PNG or WebP, up to 8 MB.</p>
    </div>
  );
}
