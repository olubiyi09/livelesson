import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Paystack (card, bank transfer, USSD). Reads PAYSTACK_SECRET_KEY: a test key
 * (sk_test_…) in development, the live key in production.
 * Docs: https://paystack.com/docs/payments/accept-payments/
 */
const API = "https://api.paystack.co";

export const PAY_CHANNELS = ["card", "bank_transfer", "ussd"] as const;
export type PayChannel = (typeof PAY_CHANNELS)[number];
export const isPayChannel = (v: unknown): v is PayChannel => PAY_CHANNELS.includes(v as PayChannel);

export function isPaystackConfigured() {
  return Boolean(process.env.PAYSTACK_SECRET_KEY);
}

function authHeaders() {
  return {
    Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
    "Content-Type": "application/json",
  };
}

/** Starts a payment and returns the Paystack page to send the student to. */
export async function initializeTransaction(input: {
  email: string;
  amountNaira: number;
  reference: string;
  callbackUrl: string;
  /** The method the student picked; Paystack's page then shows only that one. */
  channel: PayChannel;
  metadata: Record<string, unknown>;
}): Promise<string> {
  const res = await fetch(`${API}/transaction/initialize`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      email: input.email,
      amount: Math.round(input.amountNaira * 100), // kobo
      currency: "NGN",
      reference: input.reference,
      callback_url: input.callbackUrl,
      channels: input.channel === "bank_transfer" ? ["bank_transfer", "bank"] : [input.channel],
      metadata: input.metadata,
    }),
  });
  const body = (await res.json()) as { status: boolean; message: string; data?: { authorization_url: string } };
  if (!res.ok || !body.status || !body.data) throw new Error(`Paystack: ${body.message}`);
  return body.data.authorization_url;
}

export type VerifiedTransaction = {
  success: boolean;
  amountNaira: number;
  channel?: string;
  /** Last 4 digits and type of the card, when paid by card. */
  cardLast4?: string;
  cardType?: string;
  paidAt?: Date;
};

/** Asks Paystack whether a payment went through. Never trust the browser's word for it. */
export async function verifyTransaction(reference: string): Promise<VerifiedTransaction> {
  const res = await fetch(`${API}/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: authHeaders(),
    cache: "no-store",
  });
  const body = (await res.json()) as {
    status: boolean;
    data?: {
      status: string;
      amount: number;
      currency: string;
      channel?: string;
      paid_at?: string;
      authorization?: { last4?: string; card_type?: string };
    };
  };
  const d = body.data;
  if (!res.ok || !body.status || !d) return { success: false, amountNaira: 0 };
  return {
    success: d.status === "success" && d.currency === "NGN",
    amountNaira: d.amount / 100,
    channel: d.channel,
    cardLast4: d.channel === "card" ? d.authorization?.last4 : undefined,
    cardType: d.channel === "card" ? d.authorization?.card_type?.trim() : undefined,
    paidAt: d.paid_at ? new Date(d.paid_at) : undefined,
  };
}

/** Checks that a webhook really came from Paystack. */
export function isValidWebhookSignature(rawBody: string, signature: string | null) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret || !signature) return false;
  const expected = createHmac("sha512", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
