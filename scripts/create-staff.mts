/**
 * Creates a teacher or admin account, or gives an existing one a new
 * temporary password. They choose their own password at first log-in.
 * The temporary password works for TEMP_PASSWORD_DAYS days. It is emailed to
 * them when RESEND_API_KEY and EMAIL_FROM are set, and always printed here.
 *
 *   npm run create-staff -- --email ade@example.com --name "Mr. Adebayo" --role teacher
 *
 * Uses MONGODB_URI from .env.local. If it is empty, it uses the local
 * development database, so `npm run dev` must be running.
 */
import { randomInt } from "node:crypto";
import { parseArgs } from "node:util";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { MongoClient } from "mongodb";
import { isStaffRole, TEMP_PASSWORD_DAYS, tempPasswordExpiry, userAdditionalFields } from "../src/lib/auth/roles.ts";
import { deliverViaResend, isEmailConfigured, saveDevPreview } from "../src/lib/email/resend.ts";
import { staffPasswordEmail } from "../src/lib/email/templates.ts";

try {
  process.loadEnvFile(".env.local");
} catch {
  // No .env.local: use the environment as it is.
}

const { values } = parseArgs({
  options: {
    email: { type: "string" },
    name: { type: "string" },
    role: { type: "string", default: "teacher" },
  },
});

const email = values.email?.trim().toLowerCase();
const role = values.role;
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || !isStaffRole(role)) {
  console.error('Usage: npm run create-staff -- --email ade@example.com --name "Mr. Adebayo" --role teacher|admin');
  process.exit(1);
}

// Easy to read out or type: no 0/O or 1/l/I.
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
const tempPassword = Array.from({ length: 12 }, () => alphabet[randomInt(alphabet.length)]).join("");

const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27028/lessonlive?replicaSet=rs0";
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });

try {
  const auth = betterAuth({
    database: mongodbAdapter(client.db(process.env.MONGODB_DB || undefined), { client }),
    user: { additionalFields: userAdditionalFields },
    emailAndPassword: { enabled: true, disableSignUp: true },
    logger: { disabled: true },
  });
  const ctx = await auth.$context;
  const hash = await ctx.password.hash(tempPassword);

  const tempPasswordExpiresAt = tempPasswordExpiry();
  const found = await ctx.internalAdapter.findUserByEmail(email);
  let userId: string;
  if (found) {
    userId = found.user.id;
    await ctx.internalAdapter.updateUser(userId, {
      role,
      mustChangePassword: true,
      tempPasswordExpiresAt,
      ...(values.name ? { name: values.name } : {}),
    });
  } else {
    if (!values.name) {
      console.error("New account: add --name, e.g. --name \"Mr. Adebayo\"");
      process.exit(1);
    }
    const user = await ctx.internalAdapter.createUser({
      email,
      name: values.name,
      emailVerified: true,
      role,
      mustChangePassword: true,
      tempPasswordExpiresAt,
    }, { method: "admin" });
    userId = user.id;
  }

  if (await ctx.internalAdapter.findCredentialAccount(userId)) {
    await ctx.internalAdapter.updatePassword(userId, hash);
  } else {
    await ctx.internalAdapter.linkAccount({
      userId,
      providerId: "credential",
      accountId: userId,
      password: hash,
    });
  }
  // Log them out everywhere, so the old password's sessions end.
  await ctx.internalAdapter.deleteUserSessions(userId);

  const origin = process.env.BETTER_AUTH_URL ? new URL(process.env.BETTER_AUTH_URL).origin : "http://localhost:3000";
  const message = {
    to: email,
    ...staffPasswordEmail({
      name: values.name || found?.user.name,
      email,
      role,
      tempPassword,
      loginUrl: `${origin}/staff/login`,
      expiresInDays: TEMP_PASSWORD_DAYS,
      kind: found ? "reset" : "invite",
    }),
  };
  const emailed = isEmailConfigured() && (await deliverViaResend([message])) === 1;

  console.log(`${found ? "Updated" : "Created"} ${role} account for ${email}.`);
  console.log(`Temporary password: ${tempPassword} (works for ${TEMP_PASSWORD_DAYS} days)`);
  console.log(`They log in at ${origin}/staff/login and then choose their own password.`);
  if (emailed) console.log("Emailed them the temporary password.");
  else {
    console.log(isEmailConfigured() ? "The email could not be sent: give them the password yourself." : "Email is not set up (RESEND_API_KEY, EMAIL_FROM): give them the password yourself.");
    const preview = saveDevPreview(message);
    if (preview) console.log(`Email preview: ${preview}`);
  }
} catch (error) {
  console.error("Could not create the account:", (error as Error).message);
  if (!process.env.MONGODB_URI) console.error("MONGODB_URI is empty, so this needs `npm run dev` to be running.");
  process.exitCode = 1;
} finally {
  await client.close();
}
