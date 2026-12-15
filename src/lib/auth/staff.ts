import "server-only";
import { randomInt } from "node:crypto";
import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { getAuth } from "./auth";
import { isStaffRole } from "./roles";

/** Teacher and admin log-in with email and password. */
export type StaffSignInResult = { ok: true; userId: string } | { ok: false };

export async function staffSignIn(email: string, password: string): Promise<StaffSignInResult> {
  const ctx = await getAuth().$context;
  // Only staff accounts may use this log-in. Students get the same answer as
  // a wrong password, so this form does not reveal who has an account.
  const found = await ctx.internalAdapter.findUserByEmail(email);
  if (!found || !isStaffRole((found.user as { role?: unknown }).role)) return { ok: false };

  try {
    const result = await getAuth().api.signInEmail({
      body: { email, password, rememberMe: true },
      headers: await headers(),
    });
    return { ok: true, userId: result.user.id };
  } catch (error) {
    if (isAPIError(error)) return { ok: false };
    throw error;
  }
}

/** First log-in: replaces the temporary password with one the person chose. */
export async function setOwnPassword(userId: string, password: string) {
  const ctx = await getAuth().$context;
  const hash = await ctx.password.hash(password);
  await ctx.internalAdapter.updatePassword(userId, hash);
  await ctx.internalAdapter.updateUser(userId, { mustChangePassword: false });
}

// Easy to read out or type: no 0/O or 1/l/I.
const PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";

export function makeTemporaryPassword() {
  return Array.from({ length: 12 }, () => PASSWORD_ALPHABET[randomInt(PASSWORD_ALPHABET.length)]).join("");
}

export type IssueStaffResult =
  | { ok: true; userId: string; created: boolean; tempPassword: string }
  | { ok: false; error: string };

/**
 * Creates a teacher or admin account, or gives an existing staff account a new
 * temporary password. They must choose their own password at next log-in.
 * Refuses to turn a student account into staff.
 */
export async function issueStaffAccount(input: {
  email: string;
  name?: string;
  role: "teacher" | "admin";
}): Promise<IssueStaffResult> {
  const ctx = await getAuth().$context;
  const tempPassword = makeTemporaryPassword();
  const hash = await ctx.password.hash(tempPassword);

  const found = await ctx.internalAdapter.findUserByEmail(input.email);
  let userId: string;
  if (found) {
    const role = (found.user as { role?: unknown }).role;
    if (!isStaffRole(role)) return { ok: false, error: "This email belongs to a student account." };
    userId = found.user.id;
    await ctx.internalAdapter.updateUser(userId, { mustChangePassword: true, ...(input.name ? { name: input.name } : {}) });
  } else {
    if (!input.name) return { ok: false, error: "Enter their full name." };
    const user = await ctx.internalAdapter.createUser(
      { email: input.email, name: input.name, emailVerified: true, role: input.role, mustChangePassword: true },
      { method: "admin" },
    );
    userId = user.id;
  }

  if (await ctx.internalAdapter.findCredentialAccount(userId)) {
    await ctx.internalAdapter.updatePassword(userId, hash);
  } else {
    await ctx.internalAdapter.linkAccount({ userId, providerId: "credential", accountId: userId, password: hash });
  }
  // End their sessions, so the old password stops working everywhere.
  await ctx.internalAdapter.deleteUserSessions(userId);
  return { ok: true, userId, created: !found, tempPassword };
}
