"use client";

import { useRef, useTransition } from "react";
import { updateRegistrationStatus } from "@/app/admin/actions";
import { REGISTRATION_STATUSES } from "@/lib/content";
import { STATUS_LABEL } from "@/lib/registrations";

export function StatusSelect({ id, status, name }: { id: string; status: string; name: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();

  return (
    <form
      ref={formRef}
      action={(fd) => start(() => updateRegistrationStatus(fd))}
      className="flex items-center gap-2"
    >
      <input type="hidden" name="id" value={id} />
      <label className="sr-only" htmlFor={`status-${id}`}>
        Status for {name}
      </label>
      <select
        id={`status-${id}`}
        name="status"
        defaultValue={status}
        disabled={pending}
        onChange={() => formRef.current?.requestSubmit()}
        className="rounded-lg border border-line-2 bg-bg px-3 py-2 text-sm text-fg focus:border-accent focus:outline-none disabled:opacity-50"
      >
        {REGISTRATION_STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABEL[s]}
          </option>
        ))}
      </select>
      {pending && <span className="font-mono text-[11px] text-dim">Saving…</span>}
    </form>
  );
}
