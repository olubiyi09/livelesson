import "server-only";
import { randomBytes } from "node:crypto";
import { collections, type PackageDoc } from "@/lib/db/collections";
import { isProduction } from "@/lib/auth/crypto";
import { DAY_MS } from "@/lib/time";
import { initializeTransaction, isPaystackConfigured, verifyTransaction, type PayChannel } from "./paystack";

export type CheckoutResult = { ok: true; url: string } | { ok: false; error: string };

/**
 * Creates a pending payment for a package and returns where to send the
 * student: Paystack, or (in development without Paystack keys) the test
 * payment page.
 */
export async function startCheckout(input: {
  userId: string;
  email: string;
  pkg: PackageDoc;
  channel: PayChannel;
  origin: string;
}): Promise<CheckoutResult> {
  const { pkg } = input;
  if (!pkg.price) return { ok: false, error: "This package does not have a price yet." };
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
    exams: pkg.exams,
    subjects: pkg.subjects,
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
 * current package ends, so no days are lost. Safe to call twice (the
 * callback page and the webhook can both arrive).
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
  return result.modifiedCount ? "paid" : "already_paid";
}

/** Checks a Paystack payment with Paystack, then marks it paid. */
export async function confirmPaystackPayment(reference: string) {
  const { subscriptions } = await collections();
  const sub = await subscriptions.findOne({ _id: reference });
  if (!sub || sub.provider !== "paystack") return "not_found" as const;
  if (sub.status === "paid") return "already_paid" as const;
  const tx = await verifyTransaction(reference);
  if (!tx.success) return "not_paid" as const;
  return markPaid(reference, tx);
}
