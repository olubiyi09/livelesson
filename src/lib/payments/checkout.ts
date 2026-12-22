import "server-only";
import { randomBytes } from "node:crypto";
import { ObjectId } from "mongodb";
import { paidWithLabel } from "@/components/student/parts";
import { collections, type PackageDoc } from "@/lib/db/collections";
import { getDb } from "@/lib/db/mongo";
import { sendEmail } from "@/lib/email/send";
import { receiptEmail } from "@/lib/email/templates";
import { formatNaira } from "@/lib/packages";
import { siteOrigin } from "@/lib/request";
import { formatDate } from "@/lib/time";
import { isProduction } from "@/lib/auth/crypto";
import { DAY_MS } from "@/lib/time";
import { initializeTransaction, isPaystackConfigured, verifyTransaction, type PayChannel } from "./paystack";

export type CheckoutResult = { ok: true; url: string } | { ok: false; error: string };

/**
 * Creates a pending payment for the All-in-One package and returns where to
 * send the student: Paystack, or (in development without Paystack keys) the
 * test payment page.
 */
export async function startCheckout(input: {
  userId: string;
  email: string;
  pkg: PackageDoc;
  channel: PayChannel;
  origin: string;
}): Promise<CheckoutResult> {
  const { pkg } = input;
  if (!pkg.active) return { ok: false, error: "Subscriptions are paused at the moment. Please try again later." };
  if (!pkg.price) return { ok: false, error: "The package does not have a price yet." };
  const usePaystack = isPaystackConfigured();
  if (!usePaystack && isProduction) {
    return { ok: false, error: "Payments are not set up yet. Please try again later." };
  }

  const reference = `LL-${Date.now().toString(36).toUpperCase()}-${randomBytes(4).toString("hex").toUpperCase()}`;
  const { subscriptions } = await collections();
  await subscriptions.insertOne({
    _id: reference,
    userId: input.userId,
    packageId: pkg._id,
    packageName: pkg.name,
    amount: pkg.price,
    durationDays: pkg.durationDays,
    status: "pending",
    provider: usePaystack ? "paystack" : "test",
    channel: input.channel,
    createdAt: new Date(),
  });

  if (!usePaystack) return { ok: true, url: `/pay/test?reference=${reference}` };
  try {
    const url = await initializeTransaction({
      email: input.email,
      amountNaira: pkg.price,
      reference,
      callbackUrl: `${input.origin}/pay/callback`,
      channel: input.channel,
      metadata: { userId: input.userId, packageId: pkg._id, packageName: pkg.name },
    });
    return { ok: true, url };
  } catch (error) {
    console.error("[payments]", (error as Error).message);
    await subscriptions.updateOne({ _id: reference }, { $set: { status: "failed" } });
    return { ok: false, error: "We could not open the payment page. Please try again." };
  }
}

/**
 * Marks a payment as paid and works out the dates. A renewal starts when the
 * current subscription ends, so no days are lost. Safe to call twice
 * (Paystack can send the same webhook more than once).
 *
 * Only two places call this: the Paystack webhook (confirmFromWebhook) and,
 * in development, the test payment page. The browser coming back from
 * Paystack never marks a payment paid.
 */
export async function markPaid(
  reference: string,
  paid: { amountNaira: number; channel?: string; cardLast4?: string; cardType?: string; paidAt?: Date },
): Promise<"paid" | "already_paid" | "amount_mismatch" | "not_found"> {
  const { subscriptions } = await collections();
  const sub = await subscriptions.findOne({ _id: reference });
  if (!sub) return "not_found";
  if (sub.status === "paid") return "already_paid";
  if (Math.round(paid.amountNaira) < sub.amount) return "amount_mismatch";

  const now = paid.paidAt ?? new Date();
  const current = await subscriptions.findOne(
    { userId: sub.userId, status: "paid", expiresAt: { $gt: now } },
    { sort: { expiresAt: -1 } },
  );
  const startsAt = current?.expiresAt && current.expiresAt > now ? current.expiresAt : now;
  const expiresAt = new Date(startsAt.getTime() + sub.durationDays * DAY_MS);

  const result = await subscriptions.updateOne(
    { _id: reference, status: { $ne: "paid" } },
    {
      $set: {
        status: "paid",
        channel: paid.channel ?? sub.channel,
        ...(paid.cardLast4 ? { cardLast4: paid.cardLast4, cardType: paid.cardType } : {}),
        paidAt: now,
        startsAt,
        expiresAt,
      },
    },
  );
  if (!result.modifiedCount) return "already_paid";
  // Only the call that changed it to paid gets here, so the receipt goes out once.
  await emailReceipt(reference);
  return "paid";
}

/** Emails the receipt. A failure is logged; the payment stays recorded either way. */
async function emailReceipt(reference: string) {
  try {
    const { subscriptions, profiles } = await collections();
    const sub = await subscriptions.findOne({ _id: reference, status: "paid" });
    if (!sub?.paidAt || !sub.expiresAt || !ObjectId.isValid(sub.userId)) return;
    const [account, profile] = await Promise.all([
      getDb().collection<{ _id: ObjectId; email: string; name?: string }>("user").findOne({ _id: new ObjectId(sub.userId) }),
      profiles.findOne({ _id: sub.userId }, { projection: { "profile.name": 1 } }),
    ]);
    if (!account?.email) return;
    await sendEmail({
      to: account.email,
      ...receiptEmail({
        name: profile?.profile?.name || account.name,
        packageName: sub.packageName,
        amount: formatNaira(sub.amount),
        reference: sub._id,
        paidOn: formatDate(sub.paidAt),
        paidWith: paidWithLabel(sub),
        validUntil: formatDate(sub.expiresAt),
        receiptUrl: `${siteOrigin()}/account/receipts/${encodeURIComponent(sub._id)}`,
      }),
    });
  } catch (error) {
    console.error("[payments] Could not email the receipt:", (error as Error).message);
  }
}

/**
 * For the Paystack webhook only: checks the payment with Paystack (rather than
 * trusting the message alone), then marks it paid.
 */
export async function confirmFromWebhook(reference: string) {
  const { subscriptions } = await collections();
  const sub = await subscriptions.findOne({ _id: reference });
  if (!sub || sub.provider !== "paystack") return "not_found" as const;
  if (sub.status === "paid") return "already_paid" as const;
  const tx = await verifyTransaction(reference);
  if (!tx.success) return "not_paid" as const;
  return markPaid(reference, tx);
}

/**
 * For the page the student returns to: asks Paystack about one of this
 * student's pending payments and records it as failed if Paystack says it
 * failed. It never marks a payment paid; only the webhook does that.
 */
export async function recordIfFailed(userId: string, reference: string) {
  const { subscriptions } = await collections();
  const sub = await subscriptions.findOne({ _id: reference, userId });
  if (!sub || sub.provider !== "paystack" || sub.status !== "pending") return;
  try {
    const tx = await verifyTransaction(reference);
    if (tx.status === "failed" || tx.status === "reversed") {
      await subscriptions.updateOne({ _id: reference, status: "pending" }, { $set: { status: "failed" } });
    }
  } catch (error) {
    console.error("[payments] Could not check the payment:", (error as Error).message);
  }
}
