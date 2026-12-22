"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/forms/form-state";
import { isSixDigitCode } from "@/lib/validation";
import { getCurrentUser, giveConsent, resendConsentCode } from "@/lib/auth/users";
import { MINUTE_MS, hitRateLimit, waitText } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";

export async function giveConsentAction(
  token: string,
  prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const attempt = (prev.attempt ?? 0) + 1;
  if (formData.get("agree") !== "yes") {
    return { error: "Tick the box to confirm you are the parent or guardian.", attempt };
  }
  const code = String(formData.get("code") ?? "").trim();
  if (!isSixDigitCode(code)) return { error: "Enter all 6 digits of the code.", attempt };

  const ip = await clientIp();
  const limit = await hitRateLimit(`consent-give:ip:${ip}`, 30, 15 * MINUTE_MS);
  if (!limit.ok) return { error: `Too many tries. Please wait ${waitText(limit.retryInSeconds)} and try again.`, attempt };

  const visitor = await getCurrentUser();
  const result = await giveConsent(String(token), code, {
    userId: visitor?.id,
    ip,
    userAgent: (await headers()).get("user-agent") ?? "",
  });
  if (!result.ok) {
    const messages = {
      invalid: "This link no longer works. Ask your child to send a new one.",
      own_account: "You are signed in to LiveLesson as the student. A parent or guardian must open this link on their own phone.",
      expired_code: "This code has expired. Tap Resend code to get a new one.",
      too_many: "Too many wrong tries. Tap Resend code to get a new one.",
      wrong: `That code is not right. Check the text message and try again.${
        result.reason === "wrong" && result.attemptsLeft <= 2
          ? ` ${result.attemptsLeft} ${result.attemptsLeft === 1 ? "try" : "tries"} left.`
          : ""
      }`,
    };
    return { error: messages[result.reason], attempt };
  }
  redirect(`/consent/${token}`);
}

export async function resendConsentCodeAction(token: string): Promise<FormState> {
  const result = await resendConsentCode(String(token));
  if (result.ok) return { notice: "New code sent by text message." };
  if (result.reason === "cooldown" || result.reason === "limited") {
    return { error: `Please wait ${waitText(result.retryInSeconds)} before asking again.` };
  }
  if (result.reason === "unavailable") return { error: "We cannot send text messages just now. Please try again later." };
  return { error: "This link no longer works. Ask your child to send a new one." };
}
