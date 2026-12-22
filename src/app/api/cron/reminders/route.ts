import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { sendDueReminders } from "@/lib/reminders";

/**
 * Sends the class reminder emails that are due. Call it every 5 minutes with
 * the header "Authorization: Bearer <CRON_SECRET>" (Vercel Cron adds this
 * header itself when CRON_SECRET is set). Without CRON_SECRET it refuses
 * every call.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || secret.length < 16) {
    console.error("[reminders] CRON_SECRET is not set (16+ characters): refusing to run.");
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }
  if (!sameSecret(request.headers.get("authorization") ?? "", `Bearer ${secret}`)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const run = await sendDueReminders();
  if (run.emails) console.log(`[reminders] ${run.meetings} classes due, ${run.emails} emails, ${run.sent} accepted`);
  return NextResponse.json(run, { headers: { "Cache-Control": "no-store" } });
}

/** Compares without leaking, through timing, how much of the secret matched. */
function sameSecret(given: string, expected: string) {
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}
