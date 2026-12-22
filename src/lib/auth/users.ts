import "server-only";
import { headers } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { cache } from "react";
import { collections } from "@/lib/db/collections";
import { formatNigerianPhone } from "@/lib/validation";
import { STAFF_SESSION_MS, getAuth } from "./auth";
import {
  MAX_CODE_ATTEMPTS,
  RESEND_COOLDOWN_MS,
  generateCode,
  generateToken,
  hashMatches,
  isProduction,
  sha256,
} from "./crypto";
import { HOUR_MS, hitRateLimit } from "@/lib/rate-limit";
import { isSmsConfigured, sendSms } from "./notify";
import { isStaffRole, type Role } from "./roles";
import type { Profile, SignupState, User } from "./types";

const CONSENT_CODE_TTL_MS = 24 * 60 * 60_000;
const CONSENT_LINK_TTL_MS = 7 * 24 * 60 * 60_000;

/* ---------------- Current user ---------------- */

export async function getSignupState(userId: string): Promise<SignupState> {
  const { profiles } = await collections();
  const ctx = await getAuth().$context;
  const [doc, account] = await Promise.all([
    profiles.findOne({ _id: userId }),
    ctx.internalAdapter.findUserById(userId) as Promise<{
      role?: Role;
      mustChangePassword?: boolean;
    } | null>,
  ]);
  return {
    role: account?.role ?? "student",
    mustChangePassword: account?.mustChangePassword ?? false,
    profile: doc?.profile,
    guardian: doc?.guardian,
  };
}

/** The signed-in user, or null. Read once per request. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  // Read the request first: during the build this stops here, before touching
  // the database. connection() marks what follows (database, clock) as per request.
  const requestHeaders = await headers();
  await connection();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const { id, email, name, image, role, mustChangePassword } = session.user;
  // Teacher and admin sessions last 12 hours from log-in, also ones made
  // before that limit existed. An older one is ended here.
  if (isStaffRole(role) && Date.now() - new Date(session.session.createdAt).getTime() > STAFF_SESSION_MS) {
    const ctx = await getAuth().$context;
    await ctx.internalAdapter.deleteSession(session.session.token);
    return null;
  }
  const { profiles } = await collections();
  const doc = await profiles.findOne({ _id: id });
  return {
    id,
    email,
    name,
    image,
    role: (role as Role | undefined) ?? "student",
    mustChangePassword: mustChangePassword ?? false,
    profile: doc?.profile,
    guardian: doc?.guardian,
  };
});

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export function isStaff(state: SignupState): boolean {
  return isStaffRole(state.role);
}

export function needsGuardian(state: SignupState): boolean {
  return !isStaff(state) && state.profile !== undefined && state.profile.age < 18;
}

/** True once a parent or guardian has confirmed, or when none is needed. */
export function hasConsent(state: SignupState): boolean {
  return !needsGuardian(state) || state.guardian?.status === "given";
}

/**
 * Where this user should be. Teachers and admins go to the staff area (after
 * choosing their own password the first time). Students: step 1 is the
 * profile; under-18s then give a parent's number (step 2). They reach the
 * dashboard while the parent has not confirmed yet, but cannot pay or join
 * classes until they do.
 */
export function nextStepPath(state: SignupState): string {
  if (isStaff(state)) {
    if (state.mustChangePassword) return "/staff/password";
    return state.role === "admin" ? "/admin" : "/staff";
  }
  if (!state.profile) return "/onboarding/profile";
  if (needsGuardian(state) && !state.guardian) return "/onboarding/guardian";
  return "/dashboard";
}

/* ---------------- Sign-up details ---------------- */

export async function saveProfile(userId: string, profile: Profile) {
  const { profiles, consents } = await collections();
  const doc = await profiles.findOne({ _id: userId });
  const now = new Date();

  const unset: Record<string, ""> = {};
  // Someone who now says they are 18 or older no longer needs a guardian.
  if (profile.age >= 18 && doc?.guardian) {
    if (doc.guardian.status !== "given") await consents.deleteOne({ _id: doc.guardian.consentKey });
    unset.guardian = "";
  }

  await profiles.updateOne(
    { _id: userId },
    {
      $set: { profile, updatedAt: now },
      $setOnInsert: { createdAt: now },
      ...(Object.keys(unset).length ? { $unset: unset } : {}),
    },
    { upsert: true },
  );
}

/* ---------------- Parent or guardian consent ---------------- */

export type StartConsentResult =
  | { ok: true }
  | { ok: false; reason: "cooldown" | "limited"; retryInSeconds: number }
  | { ok: false; reason: "unavailable" };

/** Consent texts one student can send in a day, to any numbers (each costs money and reaches a real phone). */
const CONSENT_SENDS_PER_DAY = 5;

function secondsLeft(sentAt: Date) {
  return Math.max(0, Math.ceil((sentAt.getTime() + RESEND_COOLDOWN_MS - Date.now()) / 1000));
}

/**
 * Texts the parent a consent link and a code.
 * Sending again (or to a new number) replaces the old link.
 */
export async function startGuardianConsent(
  userId: string,
  phone: string,
  origin: string,
): Promise<StartConsentResult> {
  const { profiles, consents } = await collections();
  const doc = await profiles.findOne({ _id: userId });
  if (!doc?.profile) throw new Error("Profile missing");
  if (!isSmsConfigured()) return { ok: false, reason: "unavailable" };

  const old = doc.guardian && (await consents.findOne({ _id: doc.guardian.consentKey }));
  if (old && old.phone === phone && secondsLeft(old.codeSentAt) > 0) {
    return { ok: false, reason: "cooldown", retryInSeconds: secondsLeft(old.codeSentAt) };
  }
  const limit = await hitRateLimit(`consent-send:user:${userId}`, CONSENT_SENDS_PER_DAY, 24 * HOUR_MS);
  if (!limit.ok) return { ok: false, reason: "limited", retryInSeconds: limit.retryInSeconds };

  const token = generateToken();
  const code = generateCode();
  const consentKey = sha256(token);
  const link = `${origin}/consent/${token}`;
  const now = new Date();

  if (old && !old.givenAt) await consents.deleteOne({ _id: old._id });
  await consents.insertOne({
    _id: consentKey,
    userId,
    phone,
    codeHash: sha256(code),
    codeSentAt: now,
    codeExpiresAt: new Date(now.getTime() + CONSENT_CODE_TTL_MS),
    attempts: 0,
    createdAt: now,
    expiresAt: new Date(now.getTime() + CONSENT_LINK_TTL_MS),
    ...(isProduction ? {} : { devCode: code, devLink: link }),
  });
  await profiles.updateOne(
    { _id: userId },
    { $set: { guardian: { phone, consentKey, status: "pending" }, updatedAt: now } },
  );

  await sendSms(
    phone,
    `LiveLesson: ${doc.profile.name} wants to join live classes and needs your consent. Open ${link} and enter code ${code}.`,
  );
  return { ok: true };
}

/** What the student's waiting screen shows. */
export async function getGuardianStatus(user: User) {
  if (!user.guardian) return null;
  const { consents } = await collections();
  const consent = await consents.findOne({ _id: user.guardian.consentKey });
  return {
    phone: user.guardian.phone,
    phoneDisplay: formatNigerianPhone(user.guardian.phone),
    status: user.guardian.status,
    resendInSeconds: consent ? secondsLeft(consent.codeSentAt) : 0,
    devLink: consent?.devLink,
    devCode: consent?.devCode,
  };
}

export type ConsentView =
  | { state: "invalid" }
  | { state: "given"; studentFirstName: string }
  | {
      state: "pending";
      studentName: string;
      studentFirstName: string;
      classLevel: string;
      phoneDisplay: string;
      resendInSeconds: number;
      devCode?: string;
    };

export async function getConsentView(token: string): Promise<ConsentView> {
  const { consents, profiles } = await collections();
  const consent = await consents.findOne({ _id: sha256(token) });
  if (!consent) return { state: "invalid" };
  const student = (await profiles.findOne({ _id: consent.userId }))?.profile;
  if (!student) return { state: "invalid" };
  const firstName = student.name.split(" ")[0];
  if (consent.givenAt) return { state: "given", studentFirstName: firstName };
  if (consent.expiresAt.getTime() < Date.now()) return { state: "invalid" };
  return {
    state: "pending",
    studentName: student.name,
    studentFirstName: firstName,
    classLevel: student.classLevel,
    phoneDisplay: formatNigerianPhone(consent.phone),
    resendInSeconds: secondsLeft(consent.codeSentAt),
    devCode: consent.devCode,
  };
}

export type GiveConsentResult =
  | { ok: true }
  | { ok: false; reason: "invalid" | "expired_code" | "too_many" | "own_account" }
  | { ok: false; reason: "wrong"; attemptsLeft: number };

/** Who opened the consent page, kept with the consent as evidence (NDPA 2023). */
export type ConsentVisitor = { userId?: string; ip: string; userAgent: string };

export async function giveConsent(token: string, code: string, visitor: ConsentVisitor): Promise<GiveConsentResult> {
  const { consents, profiles } = await collections();
  const key = sha256(token);
  const consent = await consents.findOne({ _id: key });
  if (!consent) return { ok: false, reason: "invalid" };
  if (consent.givenAt) return { ok: true };
  // The student cannot confirm for themselves while signed in on this device.
  if (visitor.userId === consent.userId) return { ok: false, reason: "own_account" };
  if (consent.expiresAt.getTime() < Date.now()) return { ok: false, reason: "invalid" };
  if (consent.codeExpiresAt.getTime() < Date.now()) return { ok: false, reason: "expired_code" };
  if (consent.attempts >= MAX_CODE_ATTEMPTS) return { ok: false, reason: "too_many" };

  if (!hashMatches(code, consent.codeHash)) {
    const updated = await consents.findOneAndUpdate(
      { _id: key },
      { $inc: { attempts: 1 } },
      { returnDocument: "after" },
    );
    const attemptsLeft = MAX_CODE_ATTEMPTS - (updated?.attempts ?? MAX_CODE_ATTEMPTS);
    return attemptsLeft <= 0
      ? { ok: false, reason: "too_many" }
      : { ok: false, reason: "wrong", attemptsLeft };
  }

  // Record the consent and when it was given (NDPA 2023).
  const givenAt = new Date();
  await consents.updateOne(
    { _id: key, givenAt: { $exists: false } },
    {
      $set: { givenAt, givenFrom: { ip: visitor.ip, userAgent: visitor.userAgent.slice(0, 300) } },
      $unset: { devCode: "" },
    },
  );
  await profiles.updateOne(
    { _id: consent.userId, "guardian.consentKey": key },
    { $set: { "guardian.status": "given", "guardian.givenAt": givenAt, updatedAt: givenAt } },
  );
  return { ok: true };
}

/** Parent asks for a new code from the consent page. The link stays the same. */
export async function resendConsentCode(
  token: string,
): Promise<StartConsentResult | { ok: false; reason: "invalid" }> {
  const { consents } = await collections();
  const key = sha256(token);
  const consent = await consents.findOne({ _id: key });
  if (!consent || consent.givenAt || consent.expiresAt.getTime() < Date.now()) {
    return { ok: false, reason: "invalid" };
  }
  if (!isSmsConfigured()) return { ok: false, reason: "unavailable" };
  if (secondsLeft(consent.codeSentAt) > 0) {
    return { ok: false, reason: "cooldown", retryInSeconds: secondsLeft(consent.codeSentAt) };
  }
  const limit = await hitRateLimit(`consent-resend:${key}`, CONSENT_SENDS_PER_DAY, 24 * HOUR_MS);
  if (!limit.ok) return { ok: false, reason: "limited", retryInSeconds: limit.retryInSeconds };

  const code = generateCode();
  const now = new Date();
  await consents.updateOne(
    { _id: key },
    {
      $set: {
        codeHash: sha256(code),
        codeSentAt: now,
        codeExpiresAt: new Date(now.getTime() + CONSENT_CODE_TTL_MS),
        attempts: 0,
        ...(isProduction ? {} : { devCode: code }),
      },
    },
  );
  await sendSms(consent.phone, `LiveLesson: your consent code is ${code}.`);
  return { ok: true };
}
