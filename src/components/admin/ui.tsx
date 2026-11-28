import type { PaymentStatus, RegistrationStatus } from "@/lib/content";
import { formatMoney } from "@/lib/money";
import { PAYMENT_LABEL, STATUS_LABEL } from "@/lib/registrations";

const TONE: Record<RegistrationStatus, string> = {
  PENDING: "border-warn/40 bg-warn/10 text-warn",
  ACCEPTED: "border-ok/40 bg-ok/10 text-ok",
  WAITLISTED: "border-line-2 bg-raise text-muted",
  DECLINED: "border-bad/40 bg-bad/10 text-bad",
};

export function StatusBadge({ status }: { status: string }) {
  const s = (status in TONE ? status : "PENDING") as RegistrationStatus;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.06em] ${TONE[s]}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {STATUS_LABEL[s]}
    </span>
  );
}

export function PageTitle({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-5xl leading-[0.9] font-black uppercase md:text-6xl">{title}</h1>
        {sub && <p className="mt-3 max-w-2xl text-[15px] text-muted">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export const fmtDate = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(d);

const PAY_TONE: Record<PaymentStatus, string> = {
  PAID: "border-ok/40 bg-ok/10 text-ok",
  UNPAID: "border-warn/40 bg-warn/10 text-warn",
  NOT_REQUIRED: "border-line-2 text-muted",
};

export function PaymentBadge({ status, amountKobo, currency }: { status: string; amountKobo: number; currency: string }) {
  const s = (status in PAY_TONE ? status : "UNPAID") as PaymentStatus;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.06em] ${PAY_TONE[s]}`}>
      {PAYMENT_LABEL[s]}
      {s !== "NOT_REQUIRED" && amountKobo > 0 && <span className="normal-case">{formatMoney(amountKobo, currency)}</span>}
    </span>
  );
}
