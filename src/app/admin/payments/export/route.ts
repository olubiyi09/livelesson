import { connection, NextResponse, type NextRequest } from "next/server";
import { listPayments, type PaymentTab } from "@/lib/admin/data";
import { getCurrentUser } from "@/lib/auth/users";
import { dayKey } from "@/lib/time";

const cell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  // Quote every cell; stop spreadsheet formulas from running (=, +, -, @).
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

/** Payments as a CSV file, with the same tab and search as the page. */
export async function GET(request: NextRequest) {
  await connection();
  const user = await getCurrentUser();
  if (!user || user.role !== "admin" || user.mustChangePassword) return new NextResponse("Not allowed", { status: 403 });

  const tabParam = request.nextUrl.searchParams.get("tab");
  const tab: PaymentTab = tabParam === "active" || tabParam === "expired" ? tabParam : "payments";
  const search = request.nextUrl.searchParams.get("q")?.trim().slice(0, 80) || undefined;
  const now = new Date();
  const rows = await listPayments({ tab, search, now, limit: 10_000 });

  const head = ["Reference", "Student", "Email", "Subscription", "Amount (NGN)", "Method", "Created", "Paid", "Status", "Access from", "Access until"];
  const lines = rows.map((r) =>
    [
      r._id,
      r.studentName,
      r.studentEmail,
      r.packageName,
      r.amount,
      r.channel ?? "",
      dayKey(r.createdAt),
      r.paidAt ? dayKey(r.paidAt) : "",
      r.displayStatus,
      r.startsAt ? dayKey(r.startsAt) : "",
      r.expiresAt ? dayKey(r.expiresAt) : "",
    ]
      .map(cell)
      .join(","),
  );
  const csv = `﻿${[head.map(cell).join(","), ...lines].join("\r\n")}\r\n`;
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="lessonlive-${tab}-${dayKey(now)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
