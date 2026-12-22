import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Paystack (card, bank transfer, USSD). Reads PAYSTACK_SECRET_KEY: a test key
 * (sk_test_…) in development, the live key in production.
 * Docs: https://paystack.com/docs/payments/accept-payments/
 */
const API = "https://api.paystack.co";
/** Every call to Paystack gives up after this long. */
const TIMEOUT_MS = 15_000;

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
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const body = (await res.json()) as { status: boolean; message: string; data?: { authorization_url: string } };
  if (!res.ok || !body.status || !body.data) throw new Error(`Paystack: ${body.message}`);
  return body.data.authorization_url;
}

export type VerifiedTransaction = {
  success: boolean;
  /** Paystack's status: success, failed, abandoned, ongoing, pending, reversed… ("unknown" if the check failed). */
  status: string;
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
    signal: AbortSignal.timeout(TIMEOUT_MS),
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
  if (!res.ok || !body.status || !d) return { success: false, status: "unknown", amountNaira: 0 };
  return {
    success: d.status === "success" && d.currency === "NGN",
    status: d.status,
    amountNaira: d.amount / 100,
    channel: d.channel,
    cardLast4: d.channel === "card" ? d.authorization?.last4 : undefined,
    cardType: d.channel === "card" ? d.authorization?.card_type?.trim() : undefined,
    paidAt: d.paid_at ? new Date(d.paid_at) : undefined,
  };
}

/** How old a signed webhook may be before it is refused as a replay. */
const WEBHOOK_TOLERANCE_SECONDS = 300;

function webhookSecrets() {
  // Two comma-separated secrets while rotating; one otherwise.
  return (process.env.PAYSTACK_WEBHOOK_SECRET ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Checks that a webhook really came from Paystack, on the raw bytes of the body.
 *
 * With PAYSTACK_WEBHOOK_SECRET set (the whsec_… signing secret from the
 * Paystack dashboard), only the current `Paystack-Signature:
 * t=<unix>,v1=<keyId>:<hex>` header is accepted: HMAC-SHA512 of
 * `t + "." + body`, and `t` within 5 minutes of now, so an old message cannot
 * be replayed.
 *
 * Until that secret is set, the older `X-Paystack-Signature` (HMAC-SHA512 of
 * the body with PAYSTACK_SECRET_KEY, no replay protection) is still accepted.
 * Set the signing secret to turn the old check off.
 * Docs: https://paystack.com/docs/v2/developer-tools/integration/webhooks
 */
export function isValidWebhookSignature(rawBody: Buffer, headers: Headers, now = Math.floor(Date.now() / 1000)) {
  const secrets = webhookSecrets();
  if (secrets.length) return verifySignedHeader(rawBody, headers.get("paystack-signature"), secrets, now);
  return verifyLegacyHeader(rawBody, headers.get("x-paystack-signature"));
}

function verifySignedHeader(rawBody: Buffer, header: string | null, secrets: string[], now: number) {
  if (!header) return false;
  const parts = header.split(",").map((p) => p.trim());
  const ts = parts.find((p) => p.startsWith("t="))?.slice(2);
  if (!ts || !/^\d+$/.test(ts) || Math.abs(now - Number(ts)) > WEBHOOK_TOLERANCE_SECONDS) return false;
  const signatures = parts
    .filter((p) => p.startsWith("v1="))
    .map((p) => p.slice(p.indexOf(":") + 1))
    .filter((sig) => /^[0-9a-f]{128}$/.test(sig))
    .map((sig) => Buffer.from(sig, "hex"));
  return secrets.some((secret) => {
    const expected = createHmac("sha512", secret).update(`${ts}.`).update(rawBody).digest();
    return signatures.some((sig) => sig.length === expected.length && timingSafeEqual(expected, sig));
  });
}

function verifyLegacyHeader(rawBody: Buffer, signature: string | null) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret || !signature || !/^[0-9a-f]{128}$/i.test(signature)) return false;
  const expected = createHmac("sha512", secret).update(rawBody).digest();
  const given = Buffer.from(signature, "hex");
  return given.length === expected.length && timingSafeEqual(expected, given);
}
