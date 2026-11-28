"use client";

import { fieldName, type AnswerInput, type FormField } from "@/lib/form-fields";

const INPUT_TYPE: Record<string, string> = { text: "text", email: "email", tel: "tel", number: "text", date: "date", url: "url" };

/** Renders admin-defined questions inside a public form (names are q_<id>). */
export function ExtraFields({ fields, errors = {}, values = {}, idPrefix }: { fields: FormField[]; errors?: Record<string, string>; values?: AnswerInput; idPrefix: string }) {
  if (!fields.length) return null;
  return (
    <>
      {fields.map((f) => {
        const name = fieldName(f);
        const id = `${idPrefix}-${f.id}`;
        const err = errors[name];
        const v = values[name];
        const described = [err ? `${id}-error` : "", f.help ? `${id}-help` : ""].filter(Boolean).join(" ") || undefined;
        const common = { "data-invalid": err ? true : undefined };
        const optional = f.required ? null : <span className="opt"> (optional)</span>;

        if (f.type === "radio" || f.type === "checkboxes") {
          const picked = Array.isArray(v) ? v : typeof v === "string" ? [v] : [];
          return (
            <fieldset key={f.id} className="field choice-group" {...common} aria-describedby={described}>
              <legend>
                {f.label}
                {optional}
              </legend>
              <div className="choices">
                {f.options.map((o, i) => (
                  <label key={o} className="check" htmlFor={`${id}-${i}`} style={{ textTransform: "none", letterSpacing: 0, font: "inherit" }}>
                    <input
                      id={`${id}-${i}`}
                      type={f.type === "radio" ? "radio" : "checkbox"}
                      name={name}
                      value={o}
                      defaultChecked={picked.includes(o)}
                      required={f.required && f.type === "radio" ? true : undefined}
                    />
                    <span>{o}</span>
                  </label>
                ))}
              </div>
              {f.help && <span className="help" id={`${id}-help`}>{f.help}</span>}
              {err && <span className="field-error" id={`${id}-error`}>{err}</span>}
            </fieldset>
          );
        }

        if (f.type === "agree") {
          return (
            <div key={f.id} className="field" {...common}>
              <label className="check" htmlFor={id} style={{ textTransform: "none", letterSpacing: 0, font: "inherit" }}>
                <input type="checkbox" id={id} name={name} defaultChecked={v === "on"} required={f.required} aria-describedby={described} />
                <span>
                  {f.label}
                  {f.help ? ` ${f.help}` : ""}
                </span>
              </label>
              {err && <span className="field-error" id={`${id}-error`}>{err}</span>}
            </div>
          );
        }

        const text = typeof v === "string" ? v : "";
        return (
          <div key={f.id} className="field" {...common}>
            <label htmlFor={id}>
              {f.label}
              {optional}
            </label>
            {f.type === "textarea" ? (
              <textarea className="textarea" id={id} name={name} defaultValue={text} required={f.required} maxLength={3000} aria-describedby={described} />
            ) : f.type === "select" ? (
              <select className="select" id={id} name={name} defaultValue={text} required={f.required} aria-describedby={described}>
                <option value="">Choose…</option>
                {f.options.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            ) : (
              <input
                className="input"
                id={id}
                name={name}
                type={INPUT_TYPE[f.type] ?? "text"}
                inputMode={f.type === "number" ? "decimal" : f.type === "tel" ? "tel" : f.type === "email" ? "email" : undefined}
                defaultValue={text}
                required={f.required}
                maxLength={300}
                aria-describedby={described}
              />
            )}
            {f.help && <span className="help" id={`${id}-help`}>{f.help}</span>}
            {err && <span className="field-error" id={`${id}-error`}>{err}</span>}
          </div>
        );
      })}
    </>
  );
}
