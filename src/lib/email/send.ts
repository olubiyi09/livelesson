import "server-only";
import { deliverViaResend, isEmailConfigured, saveDevPreview, type Email } from "./resend";

/**
 * Sends email through Resend when RESEND_API_KEY and EMAIL_FROM are set.
 * Without them, development prints the text version to the terminal and saves
 * the HTML version in web/.data/emails to open in a browser. Production never
 * prints emails (they hold sign-in codes and temporary passwords): it sends
 * nothing and logs only that email is not set up. EMAIL_FROM is the sender,
 * e.g. "LiveLesson <hello@lessonlive.ng>", on a domain verified in Resend.
 * The designs are in ./templates.ts.
 */
export type { Email };
export { isEmailConfigured };

export async function sendEmail(email: Email): Promise<boolean> {
  return (await sendEmails([email])) === 1;
}

/** Sends many emails. Returns how many were accepted for delivery. */
export async function sendEmails(emails: Email[]): Promise<number> {
  if (!emails.length) return 0;
  if (isEmailConfigured()) return deliverViaResend(emails);

  if (process.env.NODE_ENV === "production") {
    console.error(`[email] Not sent (${emails.length}): RESEND_API_KEY or EMAIL_FROM is not set.`);
    return 0;
  }
  for (const e of emails.slice(0, 5)) {
    const preview = saveDevPreview(e);
    console.log(
      `[email not sent: no RESEND_API_KEY] to ${e.to}: ${e.subject}\n${e.text}\n${preview ? `Preview: ${preview}\n` : ""}`,
    );
  }
  if (emails.length > 5) console.log(`[email not sent] …and ${emails.length - 5} more`);
  return 0;
}
