/**
 * Who someone is on LiveLesson. Students sign up themselves with Google or an
 * email code. Teachers and admins are created by an admin and log in with a
 * password (see scripts/create-staff.mts).
 *
 * No "server-only" here: scripts/create-staff.mts imports this file too.
 */
export type Role = "student" | "teacher" | "admin";

export function isStaffRole(role: unknown): role is "teacher" | "admin" {
  return role === "teacher" || role === "admin";
}

/** Extra fields on Better Auth's `user` record. Users cannot set these themselves. */
export const userAdditionalFields = {
  role: { type: "string", defaultValue: "student", input: false },
  /** Set when an admin gives a temporary password; cleared when they choose their own. */
  mustChangePassword: { type: "boolean", defaultValue: false, input: false },
  /** When the temporary password stops working (see TEMP_PASSWORD_DAYS). */
  tempPasswordExpiresAt: { type: "date", required: false, input: false },
} as const;

/** How long a temporary password from an admin (or create-staff) works. */
export const TEMP_PASSWORD_DAYS = 7;

export function tempPasswordExpiry(from = Date.now()) {
  return new Date(from + TEMP_PASSWORD_DAYS * 24 * 60 * 60_000);
}

/**
 * A temporary password still pending is usable only until its expiry. Accounts
 * made before expiries existed have none: treated as expired (fail closed), so
 * an admin sends them a fresh one.
 */
export function isTempPasswordExpired(user: { mustChangePassword?: unknown; tempPasswordExpiresAt?: unknown }, now = Date.now()) {
  if (!user.mustChangePassword) return false;
  const at = user.tempPasswordExpiresAt;
  const time = at instanceof Date ? at.getTime() : typeof at === "string" ? Date.parse(at) : NaN;
  return !Number.isFinite(time) || time <= now;
}

export const MIN_PASSWORD_LENGTH = 8;
