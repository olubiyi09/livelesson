import "server-only";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { ObjectId } from "mongodb";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins/email-otp";
import { collections } from "@/lib/db/collections";
import { getDb, getMongoClient } from "@/lib/db/mongo";
import { isProduction } from "./crypto";
import { sendEmail } from "@/lib/email/send";
import { signInCodeEmail } from "@/lib/email/templates";
import { isStaffRole, MIN_PASSWORD_LENGTH, userAdditionalFields } from "./roles";

/** Teacher and admin sessions end after this long; they then log in again. */
export const STAFF_SESSION_MS = 12 * 60 * 60_000;

/** The only way a teacher or admin may start a session: email and password. */
const STAFF_SIGN_IN_PATH = "/sign-in/email";

async function isStaffUser(userId: string) {
  if (!ObjectId.isValid(userId)) return false;
  const user = await getDb().collection("user").findOne({ _id: new ObjectId(userId) }, { projection: { role: 1 } });
  return isStaffRole(user?.role);
}

/** The header rate limits read the visitor's IP from (see lib/request.ts). */
function ipAddressHeaders() {
  const custom = process.env.CLIENT_IP_HEADER?.trim().toLowerCase();
  return custom ? [custom] : ["x-real-ip", "x-forwarded-for"];
}

/**
 * Better Auth, with users and sessions stored in MongoDB.
 * Students: Google sign-in or a 6-digit email code.
 * Teachers and admins: email and password, from accounts an admin creates.
 *
 * Reads BETTER_AUTH_SECRET and BETTER_AUTH_URL from the environment.
 * Google sign-in turns on when GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set.
 */
export function isGoogleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

function createAuth() {
  return betterAuth({
    appName: "LiveLesson",
    database: mongodbAdapter(getDb(), { client: getMongoClient() }),

    socialProviders: isGoogleConfigured()
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            // Always show the account picker: shared family phones often have several Google accounts.
            prompt: "select_account",
          },
        }
      : {},

    user: { additionalFields: userAdditionalFields },

    // Teachers and admins only. Nobody can sign up with a password: an admin
    // creates staff accounts (scripts/create-staff.mts).
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: MIN_PASSWORD_LENGTH,
    },

    account: {
      // Someone who signed up with an email code and later taps "Continue with
      // Google" with the same Gmail address lands in the same account.
      // Safe because Google confirms the person owns that email.
      accountLinking: { enabled: true, trustedProviders: ["google"] },
    },

    session: {
      expiresIn: 60 * 60 * 24 * 30, // 30 days (students); staff get STAFF_SESSION_MS
      updateAge: 60 * 60 * 24, // refresh the expiry at most once a day
    },

    databaseHooks: {
      session: {
        create: {
          /**
           * Teachers and admins may only sign in with their password: not with
           * an email code and not with Google, so someone who gets into their
           * inbox or Google account does not get the admin area. Their sessions
           * last 12 hours (shorter than updateAge, so they are never extended).
           */
          async before(session, context) {
            if (!(await isStaffUser(session.userId))) return;
            if (context?.path !== STAFF_SIGN_IN_PATH) {
              // The code makes Better Auth's Google callback redirect to the login
              // page instead of showing raw JSON. It is deliberately the same code
              // Better Auth uses for any failed session, so neither the page nor the
              // URL reveals that this address belongs to a teacher or admin.
              throw new APIError("FORBIDDEN", {
                code: "unable_to_create_session",
                message: "unable to create session",
              });
            }
            return { data: { ...session, expiresAt: new Date(Date.now() + STAFF_SESSION_MS) } };
          },
        },
      },
    },

    // Only the Google callback is reachable over HTTP (see app/api/auth/[...all]/route.ts);
    // every other sign-in step goes through Server Actions, which have their own limits.
    rateLimit: { enabled: true, storage: "database" },
    advanced: { ipAddress: { ipAddressHeaders: ipAddressHeaders() } },

    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 10 * 60,
        allowedAttempts: 5,
        storeOTP: "hashed",
        async sendVerificationOTP({ email, otp }) {
          if (!isProduction) {
            const { otpSends } = await collections();
            await otpSends.updateOne({ _id: email }, { $set: { devCode: otp } });
          }
          const sent = await sendEmail({ to: email, ...signInCodeEmail({ code: otp, minutes: 10 }) });
          // In production a code nobody received is an error, not a silent success.
          if (!sent && isProduction) throw new Error("Sign-in code email not sent");
        },
      }),
      // Must stay last: lets server actions set the session cookie.
      nextCookies(),
    ],
  });
}

type Auth = ReturnType<typeof createAuth>;
// Kept per module (not on globalThis), so editing this file in development
// rebuilds it with the new settings. The database connection is shared anyway.
let auth: Auth | undefined;

/** Created on first use, so building the app does not need a database. */
export function getAuth(): Auth {
  auth ??= createAuth();
  return auth;
}
