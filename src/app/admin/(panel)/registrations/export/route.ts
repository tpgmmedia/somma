import { checkAdmin, passesTwoStep } from "@/lib/admin";
import { db } from "@/lib/db";
import { filtersToWhere, readFilters } from "@/lib/registrations";
import { answerColumns, parseAnswers } from "@/lib/form-fields";

export const dynamic = "force-dynamic";

// Quote for CSV, and defuse spreadsheet formulas (cells starting with = + - @).
function cell(v: unknown): string {
  let s = v == null ? "" : v instanceof Date ? v.toISOString() : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(req: Request) {
  const check = await checkAdmin();
  if (!check.ok || !passesTwoStep(check)) return new Response("Forbidden", { status: 403 });

  const filters = readFilters(new URL(req.url).searchParams);
  const rows = await db.registration.findMany({
    where: filtersToWhere(filters),
    orderBy: { createdAt: "desc" },
    include: { programme: { select: { name: true } } },
  });

  // One column per extra question asked (by its wording at the time).
  const extra = answerColumns(rows.map((r) => r.answers));
  const header = ["Submitted", "Programme", "Full name", "Email", "Phone", "Country", "Church or ministry", "Why they want to join", ...extra, "Status", "Payment", "Amount", "Currency", "Payment reference", "Flutterwave transaction", "Paid at"];
  const lines = [
    header,
    ...rows.map((r) => [
      r.createdAt, r.programme.name, r.fullName, r.email, r.phone, r.country, r.church, r.motivation,
      ...extra.map((label) => parseAnswers(r.answers).find((x) => x.label === label)?.value ?? ""), r.status,
      r.paymentStatus, r.amountKobo / 100, r.currency, r.paymentReference, r.paymentTransactionId, r.paidAt,
    ]),
  ];
  const csv = lines.map((l) => l.map(cell).join(",")).join("\r\n");
  const date = new Date().toISOString().slice(0, 10);

  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="somma-registrations-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
