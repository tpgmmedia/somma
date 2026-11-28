import { revalidatePath } from "next/cache";
import { applyTransaction, parseReference, verifyTransaction, verifyWebhookHash } from "@/lib/flutterwave";

export const dynamic = "force-dynamic";

// In the Flutterwave dashboard (Settings > Webhooks) set:
//   URL:         https://<your-domain>/api/flutterwave/webhook
//   Secret hash: the value saved in Admin > Settings > Payments
// It confirms payments even if the payer closes the tab before returning.
export async function POST(req: Request) {
  if (!(await verifyWebhookHash(req.headers.get("verif-hash")))) {
    return new Response("Invalid signature", { status: 401 });
  }
  try {
    const event = (await req.json()) as { event?: string; data?: { id?: number; status?: string } };
    if (event.event === "charge.completed" && event.data?.id) {
      // Never trust the webhook body alone: re-check the transaction with Flutterwave.
      const tx = await verifyTransaction(event.data.id);
      if (parseReference(tx.tx_ref)) await applyTransaction(tx);
      revalidatePath("/admin", "layout");
    }
  } catch (err) {
    console.error("[flutterwave webhook] failed", err);
    return new Response("Error", { status: 500 });
  }
  return new Response("ok");
}
