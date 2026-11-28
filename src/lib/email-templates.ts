import { db } from "@/lib/db";

/**
 * Confirmation emails. Each has a code default (below) that applies until an
 * admin saves an edited version in /admin/emails/templates.
 *
 * Keys: "programme:<slug>" for each programme (a programme without its own
 * default text starts from "programme:default"), "event:default" for events.
 */
export type Template = { key: string; subject: string; body: string; fromName: string; enabled: boolean; custom: boolean };

export const PLACEHOLDERS = {
  programme: ["name", "firstName", "programme", "amount", "reference"],
  event: ["name", "firstName", "event", "date", "location", "joinDetails", "amount", "reference"],
} as const;

const DEFAULTS: Record<string, Omit<Template, "key" | "custom">> = {
  // Supplied by SOMMA, word for word.
  "programme:school-of-apologetics": {
    subject: "Welcome to the School of Apologetics | Application Successful",
    fromName: "School of Apologetics",
    enabled: true,
    body: `Greetings of Grace,

Thank you for your interest in the School of Apologetics. We are pleased to inform you that your application has been successfully received.

As part of your onboarding process, kindly save this email address to your contacts, as all subsequent communications and important programme updates will be sent to you via email.

Please also look out for further information, including the course timetable, programme schedule, and other essential onboarding details that will guide your participation throughout the programme.

We appreciate your commitment to learning and your desire to grow in your understanding and defence of the Christian faith. We are delighted to have you join us on this learning journey.

We look forward to a rewarding and impactful learning experience together.

Warm regards,
Admissions and Programme Administration
School of Apologetics`,
  },
  "programme:basic-ministry-school": {
    subject: "Welcome to the Basic Ministry School | Registration Received",
    fromName: "Basic Ministry School",
    enabled: true,
    body: `Greetings of Grace, {{firstName}},

Thank you for registering for the Basic Ministry School. We are pleased to let you know that your registration has been received.

Kindly save this email address to your contacts, as all further communications and programme updates will be sent to you by email.

Please look out for further information, including the class schedule and joining details.

Warm regards,
The SOMMA Team
Special Ops Ministry and Missions Academy`,
  },
  "programme:default": {
    subject: "Your registration for {{programme}} has been received",
    fromName: "SOMMA",
    enabled: true,
    body: `Greetings of Grace, {{firstName}},

Thank you for registering for {{programme}}. Your registration has been received.

Kindly save this email address to your contacts, as further information and programme updates will be sent to you by email.

Warm regards,
The SOMMA Team
Special Ops Ministry and Missions Academy`,
  },
  "event:default": {
    subject: "You are registered: {{event}}",
    fromName: "SOMMA",
    enabled: true,
    body: `Greetings of Grace, {{firstName}},

Your registration for {{event}} is confirmed.

When: {{date}}
Where: {{location}}

{{joinDetails}}

Kindly save this email address to your contacts so our updates reach you.

Warm regards,
The SOMMA Team
Special Ops Ministry and Missions Academy`,
  },
};

export function defaultTemplate(key: string): Template {
  const d = DEFAULTS[key] ?? DEFAULTS[key.startsWith("event:") ? "event:default" : "programme:default"];
  return { key, ...d, custom: false };
}

export async function getTemplate(key: string): Promise<Template> {
  const row = await db.emailTemplate.findUnique({ where: { key } });
  if (!row) return defaultTemplate(key);
  return { key, subject: row.subject, body: row.body, fromName: row.fromName || defaultTemplate(key).fromName, enabled: row.enabled, custom: true };
}

/** Fills {{placeholders}}; unknown ones become blank, and lines left empty collapse. */
export function fill(text: string, values: Record<string, string | null | undefined>) {
  return text
    .replace(/\{\{\s*([a-zA-Z]+)\s*\}\}/g, (_, k: string) => (values[k] ?? "").toString())
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const firstName = (full: string) => full.trim().split(/\s+/)[0] ?? "";
