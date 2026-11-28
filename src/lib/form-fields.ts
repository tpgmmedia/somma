/**
 * Extra questions an admin adds to a form (programme registration, event
 * registration, contact). Definitions are stored as JSON on the programme or
 * event (or in a setting for the contact form). Answers are stored with the
 * question's wording at the time, so editing a question never scrambles old
 * answers. Safe to import on the client: no server code here.
 */

export const FIELD_TYPES = {
  text: "Short answer",
  textarea: "Paragraph",
  email: "Email",
  tel: "Phone number",
  number: "Number",
  date: "Date",
  url: "Link",
  select: "Dropdown (pick one)",
  radio: "Multiple choice (pick one)",
  checkboxes: "Checkboxes (pick any)",
  agree: "Tick to agree",
} as const;
export type FieldType = keyof typeof FIELD_TYPES;
export const CHOICE_TYPES: FieldType[] = ["select", "radio", "checkboxes"];

export type FormField = { id: string; label: string; type: FieldType; required: boolean; options: string[]; help: string };
export type Answer = { id: string; label: string; value: string };

export const MAX_FIELDS = 20;
export const MAX_OPTIONS = 30;
const ID = /^f_[a-z0-9]{6,16}$/;

export const newFieldId = () => {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return `f_${Array.from(bytes, (b) => (b % 36).toString(36)).join("")}${Date.now().toString(36).slice(-4)}`;
};

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max) : "");

/** Reads stored or submitted definitions, dropping anything malformed. Never throws. */
export function parseFields(value: unknown): FormField[] {
  let list: unknown = value;
  if (typeof value === "string") {
    try {
      list = JSON.parse(value);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  const out: FormField[] = [];
  const seen = new Set<string>();
  for (const raw of list.slice(0, MAX_FIELDS)) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const id = typeof r.id === "string" && ID.test(r.id) && !seen.has(r.id) ? r.id : null;
    const type = typeof r.type === "string" && r.type in FIELD_TYPES ? (r.type as FieldType) : null;
    const label = clean(r.label, 150);
    if (!id || !type || label.length < 2) continue;
    const options = CHOICE_TYPES.includes(type)
      ? [...new Set((Array.isArray(r.options) ? r.options : []).map((o) => clean(o, 100)).filter(Boolean))].slice(0, MAX_OPTIONS)
      : [];
    if (CHOICE_TYPES.includes(type) && options.length < (type === "checkboxes" ? 1 : 2)) continue;
    seen.add(id);
    out.push({ id, label, type, required: r.required === true, options, help: clean(r.help, 200) });
  }
  return out;
}

/** Checks a definitions list from the admin editor; returns a message for the first problem. */
export function checkFields(value: unknown): { fields: FormField[]; error: string | null } {
  let list: unknown = value;
  if (typeof value === "string") {
    try {
      list = value.trim() ? JSON.parse(value) : [];
    } catch {
      return { fields: [], error: "The questions could not be read. Reload the page and try again." };
    }
  }
  if (!Array.isArray(list)) return { fields: [], error: "The questions could not be read. Reload the page and try again." };
  if (list.length > MAX_FIELDS) return { fields: [], error: `Use at most ${MAX_FIELDS} extra questions.` };
  for (const [i, raw] of list.entries()) {
    const r = (raw ?? {}) as Record<string, unknown>;
    const n = `Question ${i + 1}`;
    if (clean(r.label, 150).length < 2) return { fields: [], error: `${n}: write the question.` };
    const type = r.type as FieldType;
    if (CHOICE_TYPES.includes(type)) {
      const opts = (Array.isArray(r.options) ? r.options : []).map((o) => clean(o, 100)).filter(Boolean);
      if (opts.length < (type === "checkboxes" ? 1 : 2)) return { fields: [], error: `${n}: add ${type === "checkboxes" ? "at least one option" : "at least two options"}, one per line.` };
      if (opts.length > MAX_OPTIONS) return { fields: [], error: `${n}: use at most ${MAX_OPTIONS} options.` };
    }
  }
  const fields = parseFields(list);
  if (fields.length !== list.length) return { fields: [], error: "Some questions could not be saved. Reload the page and try again." };
  return { fields, error: null };
}

export const fieldName = (f: FormField) => `q_${f.id}`;

const MAXLEN: Partial<Record<FieldType, number>> = { textarea: 3000 };
const CHECKS: Partial<Record<FieldType, [RegExp, string]>> = {
  email: [/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i, "Enter a valid email address."],
  tel: [/^\+?[0-9 ()-]{7,40}$/, "Use digits only, with an optional + for the country code."],
  number: [/^-?\d+(\.\d+)?$/, "Enter a number."],
  date: [/^\d{4}-\d{2}-\d{2}$/, "Choose a date."],
  url: [/^https?:\/\/[^\s<>"]+$/i, "Enter a full link starting with https://"],
};

export type AnswerInput = Record<string, string | string[]>;

/** Validates submitted answers against the definitions. */
export function readAnswers(fields: FormField[], fd: FormData) {
  const answers: Answer[] = [];
  const errors: Record<string, string> = {};
  const raw: AnswerInput = {};
  for (const f of fields) {
    const name = fieldName(f);
    if (f.type === "checkboxes") {
      const picked = fd.getAll(name).filter((v): v is string => typeof v === "string" && f.options.includes(v));
      raw[name] = picked;
      if (f.required && picked.length === 0) errors[name] = "Choose at least one.";
      else if (picked.length) answers.push({ id: f.id, label: f.label, value: picked.join(", ") });
      continue;
    }
    if (f.type === "agree") {
      const on = fd.get(name) === "on";
      raw[name] = on ? "on" : "";
      if (f.required && !on) errors[name] = "Please tick to confirm.";
      else answers.push({ id: f.id, label: f.label, value: on ? "Yes" : "No" });
      continue;
    }
    const v = clean(fd.get(name), MAXLEN[f.type] ?? 300);
    raw[name] = v;
    if (!v) {
      if (f.required) errors[name] = CHOICE_TYPES.includes(f.type) ? "Choose an option." : "Please answer this question.";
      continue;
    }
    if ((f.type === "select" || f.type === "radio") && !f.options.includes(v)) {
      errors[name] = "Choose one of the options.";
      continue;
    }
    const check = CHECKS[f.type];
    if (check && !check[0].test(v)) {
      errors[name] = check[1];
      continue;
    }
    answers.push({ id: f.id, label: f.label, value: v });
  }
  return { answers, errors, raw };
}

/** Reads stored answers safely. */
export function parseAnswers(value: unknown): Answer[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((a): a is Answer => !!a && typeof a === "object" && typeof (a as Answer).label === "string" && typeof (a as Answer).value === "string")
    .map((a) => ({ id: String(a.id ?? ""), label: a.label, value: a.value }));
}

/** Column headers for a CSV: every question label that appears, in first-seen order. */
export function answerColumns(rows: unknown[]): string[] {
  const cols: string[] = [];
  for (const r of rows) for (const a of parseAnswers(r)) if (!cols.includes(a.label)) cols.push(a.label);
  return cols;
}
