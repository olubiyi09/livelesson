import "server-only";
import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { collections } from "@/lib/db/collections";
import { HOUR_MS, MINUTE_MS, hitRateLimits } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { getAuth } from "./auth";
import { RESEND_COOLDOWN_MS } from "./crypto";
import { isStaffRole } from "./roles";

/**
 * Email-code sign-in on top of Better Auth, plus a one-minute wait between
 * codes to the same address (so nobody can flood an inbox), at most 6 codes an
 * hour to one address (each code allows 5 tries, so guessing stays slow) and
 * 10 codes per 15 minutes from one IP address.
 *
 * Teachers and admins never get a code: they log in with their password. They
 * see the same "check your email" screen as everyone else, so this form does
 * not reveal which addresses are staff accounts. (Better Auth also refuses a
 * staff session from a code: see databaseHooks in auth.ts.)
 */

export type SendCodeResult =
  | { ok: true }
  | { ok: false; reason: "cooldown" | "limited"; retryInSeconds: number }
  | { ok: false; reason: "unavailable" };

export async function sendEmailCode(email: string): Promise<SendCodeResult> {
  const { otpSends } = await collections();
  const existing = await otpSends.findOne({ _id: email });
  if (existing) {
    const waitMs = existing.sentAt.getTime() + RESEND_COOLDOWN_MS - Date.now();
    if (waitMs > 0) return { ok: false, reason: "cooldown", retryInSeconds: Math.ceil(waitMs / 1000) };
  }

  const limit = await hitRateLimits([
    [`email-code:email:${email}`, 6, HOUR_MS],
    [`email-code:ip:${await clientIp()}`, 10, 15 * MINUTE_MS],
  ]);
  if (!limit.ok) return { ok: false, reason: "limited", retryInSeconds: limit.retryInSeconds };

  await otpSends.updateOne(
    { _id: email },
    { $set: { sentAt: new Date() }, $unset: { devCode: "" } },
    { upsert: true },
  );

  const ctx = await getAuth().$context;
  const found = await ctx.internalAdapter.findUserByEmail(email);
  if (found && isStaffRole((found.user as { role?: unknown }).role)) return { ok: true };

  try {
    await getAuth().api.sendVerificationOTP({ body: { email, type: "sign-in" } });
  } catch (error) {
    console.error("[email-code] Could not send a code:", (error as Error).message);
    // Let them try again straight away once email works.
    await otpSends.deleteOne({ _id: email });
    return { ok: false, reason: "unavailable" };
  }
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
