import "server-only";

/**
 * Sends email through Resend (https://resend.com) when RESEND_API_KEY is set.
 * Without it, emails are printed to the terminal so nothing fails in
 * development. EMAIL_FROM is the sender, e.g. "LessonLive <hello@lessonlive.ng>",
 * and must be on a domain verified in Resend.
 */
export type Email = { to: string; subject: string; text: string };

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail(email: Email): Promise<boolean> {
  return (await sendEmails([email])) === 1;
}

/** Sends many emails, 100 per request (Resend's batch limit). Returns how many were accepted. */
export async function sendEmails(emails: Email[]): Promise<number> {
  if (!emails.length) return 0;
  if (!isEmailConfigured()) {
    for (const e of emails.slice(0, 5)) {
      console.log(`[email not sent: no RESEND_API_KEY] to ${e.to}: ${e.subject}\n${e.text}\n`);
    }
    if (emails.length > 5) console.log(`[email not sent] …and ${emails.length - 5} more`);
    return 0;
  }
  let sent = 0;
  for (let i = 0; i < emails.length; i += 100) {
    const batch = emails.slice(i, i + 100).map((e) => ({ from: process.env.EMAIL_FROM, to: [e.to], subject: e.subject, text: e.text }));
    try {
      const res = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify(batch),
      });
      if (res.ok) sent += batch.length;
      else console.error("[email]", res.status, await res.text());
    } catch (error) {
      console.error("[email]", (error as Error).message);
    }
  }
  return sent;
}
