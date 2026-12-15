/**
 * Creates a teacher or admin account, or gives an existing one a new
 * temporary password. They choose their own password at first log-in.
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
import { isStaffRole, userAdditionalFields } from "../src/lib/auth/roles.ts";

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

  const found = await ctx.internalAdapter.findUserByEmail(email);
  let userId: string;
  if (found) {
    userId = found.user.id;
    await ctx.internalAdapter.updateUser(userId, {
      role,
      mustChangePassword: true,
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

  console.log(`${found ? "Updated" : "Created"} ${role} account for ${email}.`);
  console.log(`Temporary password: ${tempPassword}`);
  console.log("They log in at /staff/login and then choose their own password.");
} catch (error) {
  console.error("Could not create the account:", (error as Error).message);
  if (!process.env.MONGODB_URI) console.error("MONGODB_URI is empty, so this needs `npm run dev` to be running.");
  process.exitCode = 1;
} finally {
  await client.close();
}
