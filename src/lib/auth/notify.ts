import "server-only";
import { isProduction } from "./crypto";

/**
 * Email goes through Resend once RESEND_API_KEY is set (see lib/email/send.ts).
 * SMS is still a mock: messages print in the terminal in development only.
 * Swap in a provider such as Termii in sendSms and isSmsConfigured.
 */

/** Whether text messages can reach a real phone. The mock only works in development. */
export function isSmsConfigured() {
  return !isProduction;
}

export async function sendSms(to: string, body: string) {
  if (!isSmsConfigured()) {
    // Never log the message itself: it holds a consent code.
    throw new Error("SMS is not set up");
  }
  console.info(`\n[mock SMS] To: ${to}\n  ${body}\n`);
}
