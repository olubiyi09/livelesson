import { NextResponse, type NextRequest } from "next/server";
import { confirmFromWebhook } from "@/lib/payments/checkout";
import { isValidWebhookSignature } from "@/lib/payments/paystack";

/**
 * Paystack tells us here when a payment succeeds, even if the student closed
 * the page before coming back. This is the only place a real payment is
 * marked paid. Set this URL in the Paystack dashboard:
 * https://your-domain/api/paystack/webhook
 */
export async function POST(request: NextRequest) {
  // The signature covers the exact bytes Paystack sent, so check those before parsing.
  const raw = Buffer.from(await request.arrayBuffer());
  if (!isValidWebhookSignature(raw, request.headers)) {
    console.warn("[paystack] Webhook refused: bad or missing signature");
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }
  let event: { event?: string; data?: { reference?: unknown } };
  try {
    event = JSON.parse(raw.toString("utf8"));
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  const reference = event.data?.reference;
  if (event.event === "charge.success" && typeof reference === "string" && reference.length <= 100) {
    // Check with Paystack again rather than trusting the message alone.
    await confirmFromWebhook(reference);
  }
  return NextResponse.json({ received: true });
}
