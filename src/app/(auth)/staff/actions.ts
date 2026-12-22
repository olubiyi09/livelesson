"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/forms/form-state";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/roles";
import { setOwnPassword, staffSignIn } from "@/lib/auth/staff";
import { getSignupState, isStaff, nextStepPath, requireUser } from "@/lib/auth/users";
import { MINUTE_MS, hitRateLimits, resetRateLimit, waitText } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { isValidEmail, normalizeEmail } from "@/lib/validation";

export async function staffLoginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const rawEmail = String(formData.get("email") ?? "");
  const email = normalizeEmail(rawEmail);
  const password = String(formData.get("password") ?? "");
  const values = { email: rawEmail };

  const fieldErrors: Record<string, string> = {};
  if (!isValidEmail(email)) fieldErrors.email = "Enter the email address we sent your password to.";
  if (!password) fieldErrors.password = "Enter your password.";
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  // 10 tries per account and 20 per IP address every 15 minutes, stored in the
  // database so they hold across servers. A right password clears the account count.
  const accountKey = `staff-login:email:${email}`;
  const limit = await hitRateLimits([
    [accountKey, 10, 15 * MINUTE_MS],
    [`staff-login:ip:${await clientIp()}`, 20, 15 * MINUTE_MS],
  ]);
  if (!limit.ok) {
    return { error: `Too many log-in tries. Please wait ${waitText(limit.retryInSeconds)} and try again.`, values };
  }

  const result = await staffSignIn(email, password);
  if (!result.ok) return { error: "That email and password do not match a teacher or admin account.", values };
  await resetRateLimit(accountKey);
  redirect(nextStepPath(await getSignupState(result.userId)));
}

export async function setPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  // Only on the first log-in, while the temporary password is still set.
  // Changing a password the person chose needs their current one (not built yet).
  if (!isStaff(user) || !user.mustChangePassword) redirect(nextStepPath(user));

  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { fieldErrors: { password: `Use at least ${MIN_PASSWORD_LENGTH} characters.` } };
  }
  if (password.length > 128) return { fieldErrors: { password: "That password is too long." } };
  if (password !== confirm) return { fieldErrors: { confirm: "The two passwords do not match." } };

  await setOwnPassword(user.id, password);
  redirect(user.role === "admin" ? "/admin" : "/staff");
}
