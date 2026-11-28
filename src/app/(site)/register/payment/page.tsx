import type { Metadata } from "next";
import Link from "next/link";
import { retryPayment } from "@/app/actions/register";
import { PageHero } from "@/components/site/blocks";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { applyTransaction, paymentsEnabled, verifyByReference, verifyTransaction } from "@/lib/flutterwave";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Payment", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Flutterwave sends people back here with ?status=...&tx_ref=...&transaction_id=...
// The page confirms the payment with Flutterwave directly; it never trusts the URL alone.
export default async function PaymentResultPage({ searchParams }: Props) {
  const sp = await searchParams;
  const ref = typeof sp.tx_ref === "string" && sp.tx_ref ? sp.tx_ref : undefined;
  const transactionId = typeof sp.transaction_id === "string" && /^\d+$/.test(sp.transaction_id) ? sp.transaction_id : undefined;

  let reg = ref ? await db.registration.findFirst({ where: { paymentReference: ref }, include: { programme: true } }) : null;
  if (reg && reg.paymentStatus !== "PAID" && paymentsEnabled() && ref) {
    try {
      await applyTransaction(transactionId ? await verifyTransaction(transactionId) : await verifyByReference(ref));
      reg = await db.registration.findUnique({ where: { id: reg.id }, include: { programme: true } });
    } catch (err) {
      console.error("[payment] verify failed", err);
    }
  }

  const paid = reg?.paymentStatus === "PAID";

  return (
    <>
      <PageHero title={paid ? "Payment" : "Payment not"} accent={paid ? "received" : "complete"} seed={121} compact />
      <section className="section" style={{ paddingTop: 32 }}>
        <div className="wrap" style={{ maxWidth: 860 }}>
          {!reg ? (
            <div className="success" style={{ borderColor: "var(--line-2)", background: "var(--surface)" }}>
              <h2>We could not find this payment</h2>
              <p>If you were charged, please contact us with your payment receipt and we will sort it out.</p>
              <Link className="btn btn-ghost" href="/contact?topic=Registration%20help">Contact us</Link>
            </div>
          ) : paid ? (
            <div className="success" role="status">
              <span className="ico" style={{ fontSize: 40, color: "var(--gold)" }} aria-hidden="true">check</span>
              <h2>You are registered</h2>
              <p>
                We received {formatMoney(reg.amountKobo, reg.currency)} for the <strong style={{ color: "var(--fg)" }}>{reg.programme.name}</strong>. The SOMMA team will
                contact you at {reg.email} with the next steps.
              </p>
              <p className="mono" style={{ fontSize: 12, color: "var(--dim)" }}>Reference {reg.paymentReference}</p>
              <Link className="btn btn-ghost" href={`/programmes/${reg.programme.slug}`}>Back to the programme</Link>
            </div>
          ) : (
            <div className="success" style={{ borderColor: "var(--line-2)", background: "var(--surface)" }}>
              <h2>Your place is saved</h2>
              <p>
                We have your registration for the {reg.programme.name}, but the {formatMoney(reg.amountKobo, reg.currency)} payment has not gone through yet. You can
                try again now. If you were charged, contact us and we will confirm it.
              </p>
              <div className="hero-actions">
                {paymentsEnabled() && (
                  <form action={retryPayment}>
                    <input type="hidden" name="registrationId" value={reg.id} />
                    <button className="btn btn-primary btn-lg" type="submit">
                      Try payment again <span className="ico" aria-hidden="true">arrow_forward</span>
                    </button>
                  </form>
                )}
                <Link className="btn btn-ghost btn-lg" href="/contact?topic=Registration%20help">Contact us</Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
