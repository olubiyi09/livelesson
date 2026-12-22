import { NextResponse, connection, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/users";
import { recordIfFailed } from "@/lib/payments/checkout";

/**
 * Where Paystack sends the student after paying. This never marks a payment
 * paid (only the webhook does); for the signed-in student's own payment it
 * records a failure, then shows the payment page, which waits for the webhook.
 */
export async function GET(request: NextRequest) {
  await connection(); // per request, never prerendered
  const raw = request.nextUrl.searchParams.get("reference") ?? request.nextUrl.searchParams.get("trxref");
  const reference = raw && raw.length <= 100 ? raw : null;
  if (!reference) return NextResponse.redirect(new URL("/subscribe", request.url));

  const user = await getCurrentUser();
  if (user) await recordIfFailed(user.id, reference);
  return NextResponse.redirect(new URL(`/payment/${encodeURIComponent(reference)}`, request.url));
}
