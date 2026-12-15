import { NextResponse, type NextRequest } from "next/server";
import { confirmPaystackPayment } from "@/lib/payments/checkout";
import { isValidWebhookSignature } from "@/lib/payments/paystack";

/**
 * Paystack tells us here when a payment succeeds, even if the student closed
 * the page before coming back. Set this URL in the Paystack dashboard:
 * https://your-domain/api/paystack/webhook
 */
export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (!isValidWebhookSignature(raw, request.headers.get("x-paystack-signature"))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }
  const event = JSON.parse(raw) as { event: string; data?: { reference?: string } };
  if (event.event === "charge.success" && event.data?.reference) {
    // Check with Paystack again rather than trusting the message alone.
    await confirmPaystackPayment(event.data.reference);
  }
  return NextResponse.json({ received: true });
}
