import { checkAdmin, passesTwoStep } from "@/lib/admin";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function cell(v: unknown): string {
  let s = v == null ? "" : v instanceof Date ? v.toISOString() : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const check = await checkAdmin();
  if (!check.ok || !passesTwoStep(check)) return new Response("Forbidden", { status: 403 });
  const { id } = await params;
  const e = await db.event.findUnique({ where: { id }, include: { registrations: { orderBy: { createdAt: "asc" } } } });
  if (!e) return new Response("Not found", { status: 404 });

  const header = ["Registered", "Full name", "Email", "Phone", "Church or ministry", "Status", "Payment", "Amount", "Currency", "Payment reference", "Flutterwave transaction", "Paid at"];
  const rows = e.registrations.map((r) => [
    r.createdAt, r.fullName, r.email, r.phone, r.church, r.status, r.paymentStatus, r.amountKobo / 100, r.currency, r.paymentReference, r.paymentTransactionId, r.paidAt,
  ]);
  const csv = [header, ...rows].map((l) => l.map(cell).join(",")).join("\r\n");
  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${e.slug}-attendees.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
