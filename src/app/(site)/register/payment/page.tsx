import type { Metadata } from "next";
import Link from "next/link";
import { retryPayment } from "@/app/actions/register";
import { PageHero } from "@/components/site/blocks";
import { applyTransaction, findByReference, paymentsEnabled, verifyByReference, verifyTransaction } from "@/lib/flutterwave";
import { formatMoney } from "@/lib/money";
import { LIMITS, allowIp } from "@/lib/rate-limit";
import { SITE } from "@/lib/content";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Payment", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Flutterwave sends people back here with ?status=...&tx_ref=...&transaction_id=...
// The page confirms the payment with Flutterwave directly; it never trusts the URL alone.
export default async function PaymentResultPage({ searchParams }: Props) {
  const sp = await searchParams;
  const ref = typeof sp.tx_ref === "string" && sp.tx_ref ? sp.tx_ref : undefined;
  const transactionId = typeof sp.transaction_id === "string" && /^\d+$/.test(sp.transaction_id) ? sp.transaction_id : undefined;

  const payments = await paymentsEnabled();
  let found = ref ? await findByReference(ref) : null;
  if (found && found.reg.paymentStatus !== "PAID" && payments && ref && (await allowIp(LIMITS.payment))) {
    try {
      // Only trust a transaction that belongs to this page's own reference.
      let tx = transactionId ? await verifyTransaction(transactionId) : null;
      if (!tx || tx.tx_ref !== ref) tx = await verifyByReference(ref);
      if (tx.tx_ref === ref) await applyTransaction(tx);
    } catch (err) {
      console.error("[payment] verify failed", err);
    }
    found = await findByReference(ref);
  }

  const paid = found?.reg.paymentStatus === "PAID";
  const joinDetails = found?.kind === "event" && paid ? found.reg.event.joinDetails : null;

  return (
    <>
      <PageHero title={paid ? "Payment" : "Payment not"} accent={paid ? "received" : "complete"} seed={121} compact />
      <section className="section" style={{ paddingTop: 32 }}>
        <div className="wrap" style={{ maxWidth: 860 }}>
          {!found ? (
            <div className="success" style={{ borderColor: "var(--line-2)", background: "var(--surface)" }}>
              <h2>We could not find this payment</h2>
              <p>If you were charged, email your payment receipt to <a href={`mailto:${SITE.admissionsEmail}`} style={{ color: "var(--fg)", textDecoration: "underline" }}>{SITE.admissionsEmail}</a> and we will sort it out.</p>
              <Link className="btn btn-ghost" href="/contact?topic=Registration%20help">Contact us</Link>
            </div>
          ) : paid ? (
            <div className="success" role="status">
              <span className="ico" style={{ fontSize: 40, color: "var(--gold)" }} aria-hidden="true">check</span>
              <h2>You are registered</h2>
              <p>
                We received {formatMoney(found.reg.amountKobo, found.reg.currency)} for <strong style={{ color: "var(--fg)" }}>{found.title}</strong>. The SOMMA team
                will contact you at {found.reg.email} with the next steps.
              </p>
              {joinDetails && (
                <div className="join-details">
                  <span>How to join</span>
                  <p>{joinDetails}</p>
                </div>
              )}
              <p className="mono" style={{ fontSize: 12, color: "var(--dim)" }}>Reference {found.reg.paymentReference}</p>
              <Link className="btn btn-ghost" href={found.href}>Back to {found.kind === "event" ? "the event" : "the programme"}</Link>
            </div>
          ) : (
            <div className="success" style={{ borderColor: "var(--line-2)", background: "var(--surface)" }}>
              <h2>Your place is saved</h2>
              <p>
                We have your registration for {found.title}, but the {formatMoney(found.reg.amountKobo, found.reg.currency)} payment has not gone through yet. You can
                try again now. If you were charged, email <a href={`mailto:${SITE.admissionsEmail}`} style={{ color: "var(--fg)", textDecoration: "underline" }}>{SITE.admissionsEmail}</a> and we will confirm it.
              </p>
              <div className="hero-actions">
                {payments && (
                  <form action={retryPayment}>
                    <input type="hidden" name="registrationId" value={found.reg.id} />
                    <input type="hidden" name="kind" value={found.kind} />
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
