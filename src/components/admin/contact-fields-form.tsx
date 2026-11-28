"use client";

import { useActionState } from "react";
import { saveContactFields, type FieldsFormState } from "@/app/admin/actions";
import { FormFieldsEditor } from "@/components/admin/form-fields-editor";
import type { FormField } from "@/lib/form-fields";

export function ContactFieldsForm({ initial }: { initial: FormField[] }) {
  const [state, action, pending] = useActionState<FieldsFormState, FormData>(saveContactFields, null);
  return (
    <form action={action} className="grid gap-5">
      <FormFieldsEditor name="formFields" initial={initial} intro="Asked on the public contact page after name, email, phone, topic and message." />
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className="rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-2 disabled:opacity-60">
          {pending ? "Saving…" : "Save contact form questions"}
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
