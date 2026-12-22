"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/forms/form-state";
import { getAuth, isGoogleConfigured } from "@/lib/auth/auth";
import { sendEmailCode, verifyEmailCode } from "@/lib/auth/email-code";
import { clearPendingEmail, getPendingEmail, setPendingEmail } from "@/lib/auth/pending-email";
import { getSignupState, nextStepPath } from "@/lib/auth/users";
import { MINUTE_MS, hitRateLimit, waitText } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { isSixDigitCode, isValidEmail, normalizeEmail } from "@/lib/validation";

export async function googleAction(): Promise<FormState> {
  if (!isGoogleConfigured()) {
    return { error: "Google sign-in is not set up yet. Use your email for now." };
  }

  const result = await getAuth().api.signInSocial({
    body: {
      provider: "google",
      // After Google, /auth/continue sends them to their next sign-up step.
      callbackURL: "/auth/continue",
      errorCallbackURL: "/login",
    },
    headers: await headers(),
  });
  if (!("url" in result) || !result.url) {
    return { error: "We could not open Google sign-in. Please try again." };
  }
  redirect(result.url);
}

export async function sendCodeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = String(formData.get("email") ?? "");
  const email = normalizeEmail(raw);
  if (!isValidEmail(email)) {
    return {
      fieldErrors: { email: "Enter a valid email address, like name@gmail.com." },
      values: { email: raw },
    };
  }

  // During the one-minute wait a code is already on its way, so carry on to the code screen.
  const result = await sendEmailCode(email);
  if (!result.ok && result.reason === "limited") {
    return { error: `Too many codes asked for. Please wait ${waitText(result.retryInSeconds)} and try again.`, values: { email: raw } };
  }
  if (!result.ok && result.reason === "unavailable") {
    return { error: "We could not send the code just now. Please try again in a few minutes.", values: { email: raw } };
  }
  await setPendingEmail(email);
  redirect("/login/verify");
}

export async function verifyCodeAction(prev: FormState, formData: FormData): Promise<FormState> {
  const attempt = (prev.attempt ?? 0) + 1;
  const email = await getPendingEmail();
  if (!email) redirect("/login");

  const code = String(formData.get("code") ?? "").trim();
  if (!isSixDigitCode(code)) return { error: "Enter all 6 digits of the code.", attempt };

  const limit = await hitRateLimit(`email-code-verify:ip:${await clientIp()}`, 30, 15 * MINUTE_MS);
  if (!limit.ok) return { error: `Too many tries. Please wait ${waitText(limit.retryInSeconds)} and try again.`, attempt };

  const result = await verifyEmailCode(email, code);
  if (!result.ok) {
    const messages = {
      wrong: "That code is not right. Check the email and try again.",
      expired: "This code has expired. Tap Resend code to get a new one.",
      too_many: "Too many wrong tries. Tap Resend code to get a new one.",
    };
    return { error: messages[result.reason], attempt };
  }

  await clearPendingEmail();
  redirect(nextStepPath(await getSignupState(result.userId)));
}

export async function resendCodeAction(): Promise<FormState> {
  const email = await getPendingEmail();
  if (!email) redirect("/login");
  const result = await sendEmailCode(email);
  if (!result.ok) {
    if (result.reason === "unavailable") return { error: "We could not send the code just now. Please try again in a few minutes." };
    return { error: `Please wait ${waitText(result.retryInSeconds)} before asking again.` };
  }
  return { notice: "New code sent. Check your inbox." };
}

export async function signOutAction() {
  await getAuth().api.signOut({ headers: await headers() });
  redirect("/login");
}
