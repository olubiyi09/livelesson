import { NextResponse, connection, type NextRequest } from "next/server";
import { confirmPaystackPayment } from "@/lib/payments/checkout";

/** Where Paystack sends the student after paying. Checks the payment with Paystack. */
export async function GET(request: NextRequest) {
  await connection(); // per request, never prerendered
  const reference = request.nextUrl.searchParams.get("reference") ?? request.nextUrl.searchParams.get("trxref");
  const result = reference ? await confirmPaystackPayment(reference) : "not_found";
  // The payment page shows the result (paid, still confirming, or failed).
  const to = reference && result !== "not_found" ? `/payment/${encodeURIComponent(reference)}` : "/packages";
  return NextResponse.redirect(new URL(to, request.url));
}
