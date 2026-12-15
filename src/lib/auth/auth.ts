import "server-only";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins/email-otp";
import { collections } from "@/lib/db/collections";
import { getDb, getMongoClient } from "@/lib/db/mongo";
import { isProduction } from "./crypto";
import { sendEmail } from "./notify";
import { MIN_PASSWORD_LENGTH, userAdditionalFields } from "./roles";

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
    appName: "LessonLive",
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
      expiresIn: 60 * 60 * 24 * 30, // 30 days
      updateAge: 60 * 60 * 24, // refresh the expiry at most once a day
    },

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
          await sendEmail(
            email,
            "Your LessonLive code",
            `Your code is ${otp}. It expires in 10 minutes. Never share it with anyone.`,
          );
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
