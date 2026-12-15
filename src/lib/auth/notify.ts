import "server-only";
import { sendEmail as send } from "@/lib/email/send";

/**
 * Email goes through Resend once RESEND_API_KEY is set (see lib/email/send.ts),
 * and is printed to the terminal until then. SMS is still a mock: swap in a
 * provider such as Termii here.
 */

export async function sendEmail(to: string, subject: string, body: string) {
  await send({ to, subject, text: body });
}

export async function sendSms(to: string, body: string) {
  console.info(`\n[mock SMS] To: ${to}\n  ${body}\n`);
}
