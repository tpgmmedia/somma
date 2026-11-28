"use client";

import { useState } from "react";
import { CHOICE_TYPES, FIELD_TYPES, MAX_FIELDS, newFieldId, type FieldType, type FormField } from "@/lib/form-fields";

const input = "w-full rounded-lg border border-line-2 bg-bg px-3 py-2 text-[14px] text-fg focus:border-accent focus:outline-none";
const label = "font-mono text-[10px] uppercase tracking-[0.1em] text-dim";
const iconBtn = "grid size-8 place-items-center rounded-full border border-line-2 text-muted hover:border-fg hover:text-fg disabled:opacity-30";

type Draft = FormField & { optionsText: string };
const toDraft = (f: FormField): Draft => ({ ...f, optionsText: f.options.join("\n") });
const fromDraft = (d: Draft): FormField => ({
  id: d.id,
  label: d.label,
  type: d.type,
  required: d.required,
  help: d.help,
  options: CHOICE_TYPES.includes(d.type) ? d.optionsText.split("\n").map((o) => o.trim()).filter(Boolean) : [],
});

/**
 * Lets an admin add extra questions to a form. The list is submitted as JSON in a
 * hidden input called `name`; the server checks it again before saving.
 */
export function FormFieldsEditor({ name, initial, intro }: { name: string; initial: FormField[]; intro: string }) {
  const [rows, setRows] = useState<Draft[]>(() => initial.map(toDraft));
  const set = (i: number, patch: Partial<Draft>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const move = (i: number, by: -1 | 1) =>
    setRows((r) => {
      const next = [...r];
      const [x] = next.splice(i, 1);
      next.splice(i + by, 0, x);
      return next;
    });
  const add = () => setRows((r) => [...r, { id: newFieldId(), label: "", type: "text", required: false, options: [], help: "", optionsText: "" }]);

  return (
    <div className="grid gap-4">
      <input type="hidden" name={name} value={JSON.stringify(rows.map(fromDraft))} />
      <div>
        <div className="font-display text-xl font-extrabold uppercase">Extra questions</div>
        <p className="mt-1 text-sm text-muted">{intro}</p>
      </div>

      {rows.length === 0 && <p className="rounded-xl border border-dashed border-line-2 px-4 py-3 text-sm text-dim">No extra questions. Only the standard fields are asked.</p>}

      <ol className="grid gap-3">
        {rows.map((f, i) => (
          <li key={f.id} className="grid gap-3 rounded-xl border border-line-2 bg-bg/40 p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[11px] text-dim">Question {i + 1}</span>
              <div className="flex items-center gap-1.5">
                <button type="button" className={iconBtn} onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move question ${i + 1} up`}>↑</button>
                <button type="button" className={iconBtn} onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={`Move question ${i + 1} down`}>↓</button>
                <button type="button" className={`${iconBtn} hover:border-bad hover:text-bad`} onClick={() => setRows((r) => r.filter((_, j) => j !== i))} aria-label={`Remove question ${i + 1}`}>×</button>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
              <div className="grid gap-1">
                <label className={label} htmlFor={`${f.id}-label`}>Question</label>
                <input id={`${f.id}-label`} className={input} value={f.label} maxLength={150} placeholder="e.g. Which state do you live in?" onChange={(e) => set(i, { label: e.target.value })} />
              </div>
              <div className="grid gap-1">
                <label className={label} htmlFor={`${f.id}-type`}>Answer type</label>
                <select id={`${f.id}-type`} className={input} value={f.type} onChange={(e) => set(i, { type: e.target.value as FieldType })}>
                  {Object.entries(FIELD_TYPES).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
            </div>
            {CHOICE_TYPES.includes(f.type) && (
              <div className="grid gap-1">
                <label className={label} htmlFor={`${f.id}-options`}>Options, one per line</label>
                <textarea id={`${f.id}-options`} className={input} rows={4} value={f.optionsText} placeholder={"Option one\nOption two"} onChange={(e) => set(i, { optionsText: e.target.value })} />
              </div>
            )}
            <div className="grid gap-3 md:grid-cols-[2fr_1fr] md:items-end">
              <div className="grid gap-1">
                <label className={label} htmlFor={`${f.id}-help`}>Help text (optional)</label>
                <input id={`${f.id}-help`} className={input} value={f.help} maxLength={200} placeholder={f.type === "agree" ? "e.g. I agree to the code of conduct" : "Shown under the question"} onChange={(e) => set(i, { help: e.target.value })} />
              </div>
              <label className="flex items-center gap-2 pb-2 text-sm text-fg">
                <input type="checkbox" className="size-4 accent-[#d42b2f]" checked={f.required} onChange={(e) => set(i, { required: e.target.checked })} />
                Required
              </label>
            </div>
          </li>
        ))}
      </ol>

      <div>
        <button type="button" onClick={add} disabled={rows.length >= MAX_FIELDS} className="rounded-full border border-line-2 px-4 py-2 text-sm font-semibold hover:border-fg disabled:opacity-50">
          + Add a question
        </button>
      </div>
    </div>
  );
}
