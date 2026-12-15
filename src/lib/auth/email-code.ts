import "server-only";
import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { collections } from "@/lib/db/collections";
import { getAuth } from "./auth";
import { RESEND_COOLDOWN_MS } from "./crypto";

/**
 * Email-code sign-in on top of Better Auth, plus a one-minute wait between
 * codes to the same address (so nobody can flood an inbox).
 */

export type SendCodeResult =
  | { ok: true }
  | { ok: false; reason: "cooldown"; retryInSeconds: number };

export async function sendEmailCode(email: string): Promise<SendCodeResult> {
  const { otpSends } = await collections();
  const existing = await otpSends.findOne({ _id: email });
  if (existing) {
    const waitMs = existing.sentAt.getTime() + RESEND_COOLDOWN_MS - Date.now();
    if (waitMs > 0) return { ok: false, reason: "cooldown", retryInSeconds: Math.ceil(waitMs / 1000) };
  }

  await otpSends.updateOne(
    { _id: email },
    { $set: { sentAt: new Date() }, $unset: { devCode: "" } },
    { upsert: true },
  );
  await getAuth().api.sendVerificationOTP({ body: { email, type: "sign-in" } });
  return { ok: true };
}

/** What the "Enter the code" screen needs to know about the last code sent. */
export async function getEmailCodeStatus(email: string) {
  const { otpSends } = await collections();
  const record = await otpSends.findOne({ _id: email });
  if (!record) return null;
  const waitMs = record.sentAt.getTime() + RESEND_COOLDOWN_MS - Date.now();
  return { resendInSeconds: Math.max(0, Math.ceil(waitMs / 1000)), devCode: record.devCode };
}

export type VerifyCodeResult =
  | { ok: true; userId: string }
  | { ok: false; reason: "wrong" | "expired" | "too_many" };

/** Checks the code and, if right, signs in (creating the account on first use). */
export async function verifyEmailCode(email: string, code: string): Promise<VerifyCodeResult> {
  try {
    const result = await getAuth().api.signInEmailOTP({
      body: { email, otp: code },
      headers: await headers(),
    });
    const { otpSends } = await collections();
    await otpSends.deleteOne({ _id: email });
    return { ok: true, userId: result.user.id };
  } catch (error) {
    if (!isAPIError(error)) throw error;
    const code = (error.body as { code?: string } | undefined)?.code;
    if (code === "OTP_EXPIRED") return { ok: false, reason: "expired" };
    if (code === "TOO_MANY_ATTEMPTS") return { ok: false, reason: "too_many" };
    return { ok: false, reason: "wrong" };
  }
}
