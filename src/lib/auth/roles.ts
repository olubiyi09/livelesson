/**
 * Who someone is on LessonLive. Students sign up themselves with Google or an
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
} as const;

export const MIN_PASSWORD_LENGTH = 8;
