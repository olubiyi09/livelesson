"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/forms/form-state";
import { isSixDigitCode } from "@/lib/validation";
import { giveConsent, resendConsentCode } from "@/lib/auth/users";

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

  const result = await giveConsent(token, code);
  if (!result.ok) {
    const messages = {
      invalid: "This link no longer works. Ask your child to send a new one.",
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
  const result = await resendConsentCode(token);
  if (result.ok) return { notice: "New code sent by text message." };
  if (result.reason === "cooldown") {
    return { error: `Please wait ${result.retryInSeconds} seconds before asking again.` };
  }
  return { error: "This link no longer works. Ask your child to send a new one." };
}
