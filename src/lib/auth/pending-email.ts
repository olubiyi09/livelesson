import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { isProduction } from "./crypto";

/**
 * Remembers which email a code was sent to, between "Send code" and
 * "Enter the code", so the email stays out of the URL.
 */
const PENDING_EMAIL_COOKIE = "ll_pending_email";

export async function setPendingEmail(email: string) {
  (await cookies()).set(PENDING_EMAIL_COOKIE, email, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    path: "/",
    maxAge: 15 * 60,
  });
}

export async function getPendingEmail(): Promise<string | null> {
  const email = (await cookies()).get(PENDING_EMAIL_COOKIE)?.value ?? null;
  await connection(); // the code screen then reads the database and the clock per request
  return email;
}

export async function clearPendingEmail() {
  (await cookies()).delete(PENDING_EMAIL_COOKIE);
}
