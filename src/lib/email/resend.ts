/**
 * Delivery through Resend (https://resend.com). Shared by the app (send.ts)
 * and scripts/create-staff.mts, so no "server-only" here. Never logs message
 * content: emails hold sign-in codes and temporary passwords.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

export type Email = { to: string; subject: string; text: string; html?: string };

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

/** Sends through Resend, 100 per request (its batch limit). Returns how many were accepted. */
export async function deliverViaResend(emails: Email[]): Promise<number> {
  let sent = 0;
  for (let i = 0; i < emails.length; i += 100) {
    const batch = emails.slice(i, i + 100).map((e) => ({
      from: process.env.EMAIL_FROM,
      to: [e.to],
      subject: e.subject,
      text: e.text,
      ...(e.html ? { html: e.html } : {}),
    }));
    try {
      const res = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify(batch),
        signal: AbortSignal.timeout(15_000),
      });
      if (res.ok) sent += batch.length;
      else console.error("[email]", res.status, await res.text());
    } catch (error) {
      console.error("[email]", (error as Error).message);
    }
  }
  return sent;
}

/**
 * Development only, when email is not set up: saves the HTML version to
 * web/.data/emails so you can open it in a browser. Returns the file path.
 */
export function saveDevPreview(email: Email): string | null {
  if (process.env.NODE_ENV === "production" || !email.html) return null;
  try {
    const dir = path.join(process.cwd(), ".data", "emails");
    mkdirSync(dir, { recursive: true });
    const slug = email.subject.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
    const file = path.join(dir, `${new Date().toISOString().replace(/[:.]/g, "-")}-${slug}.html`);
    writeFileSync(file, email.html);
    return file;
  } catch {
    return null;
  }
}
