"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/forms/form-state";
import { isProduction } from "@/lib/auth/crypto";
import { hasConsent, isStaff, nextStepPath, requireUser } from "@/lib/auth/users";
import { collections } from "@/lib/db/collections";
import { markPaid, startCheckout } from "@/lib/payments/checkout";
import { isPayChannel } from "@/lib/payments/paystack";
import { HOUR_MS, hitRateLimit, waitText } from "@/lib/rate-limit";
import { requestOrigin } from "@/lib/request";
import { getPlan } from "@/lib/plan";
import { setClassReminder, setEmailReminders } from "@/lib/student/data";

async function requireStudent() {
  const user = await requireUser();
  if (isStaff(user) || !user.profile) redirect(nextStepPath(user));
  return user;
}

/** "Pay ₦…" on the checkout page: opens Paystack (or the test page) for the All-in-One package. */
export async function payAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireStudent();
  if (!hasConsent(user)) {
    return { error: "A parent or guardian needs to confirm your account before you can pay." };
  }
  const pkg = await getPlan();
  const channel = formData.get("channel");
  if (!isPayChannel(channel)) return { error: "Choose how you want to pay." };
  const limit = await hitRateLimit(`checkout:user:${user.id}`, 10, HOUR_MS);
  if (!limit.ok) return { error: `Too many payment attempts. Please wait ${waitText(limit.retryInSeconds)} and try again.` };

  const result = await startCheckout({ userId: user.id, email: user.email, pkg, channel, origin: await requestOrigin() });
  if (!result.ok) return { error: result.error };
  redirect(result.url);
}

/** Development only: completes a test payment without Paystack. */
export async function payTestAction(formData: FormData) {
  if (isProduction) redirect("/dashboard");
  const user = await requireStudent();
  const reference = String(formData.get("reference") ?? "");
  const { subscriptions } = await collections();
  const sub = await subscriptions.findOne({ _id: reference, userId: user.id, provider: "test" });
  if (!sub) redirect("/subscribe");
  await markPaid(reference, {
    amountNaira: sub.amount,
    channel: sub.channel,
    // Paystack's test card ends in 4081.
    ...(sub.channel === "card" ? { cardLast4: "4081", cardType: "visa" } : {}),
  });
  redirect(`/payment/${reference}`);
}

/** Development only: the "Cancel" button on the test payment page. */
export async function cancelTestPaymentAction(formData: FormData) {
  if (isProduction) redirect("/dashboard");
  const user = await requireStudent();
  const reference = String(formData.get("reference") ?? "");
  const { subscriptions } = await collections();
  await subscriptions.updateOne({ _id: reference, userId: user.id, provider: "test", status: "pending" }, { $set: { status: "failed" } });
  redirect(`/payment/${reference}`);
}

export async function setClassReminderAction(classId: string, on: boolean) {
  const user = await requireStudent();
  // Values from the browser: check their types too.
  await setClassReminder(user.id, String(classId), on === true);
  revalidatePath("/classes");
}

export async function setEmailRemindersAction(on: boolean) {
  const user = await requireStudent();
  await setEmailReminders(user.id, on);
  revalidatePath("/account");
}
