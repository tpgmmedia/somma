import { parseAnswers } from "@/lib/form-fields";

/** Answers to a form's extra questions, collapsed under the person. */
export function AnswerList({ answers, open = false }: { answers: unknown; open?: boolean }) {
  const list = parseAnswers(answers);
  if (!list.length) return null;
  return (
    <details className="mt-2 max-w-md" open={open}>
      <summary className="cursor-pointer text-xs text-accent">Answers to extra questions ({list.length})</summary>
      <dl className="mt-2 grid gap-2">
        {list.map((a) => (
          <div key={a.id || a.label}>
            <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-dim">{a.label}</dt>
            <dd className="whitespace-pre-line text-sm text-fg/90">{a.value}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
