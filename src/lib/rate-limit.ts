import "server-only";
import { collections } from "@/lib/db/collections";

/**
 * Counts attempts in MongoDB, so the limits hold across server instances and
 * restarts. Each key allows `max` attempts per `windowMs`; the window starts
 * at the first attempt. Counters delete themselves when they expire.
 */
export type RateLimitResult = { ok: true } | { ok: false; retryInSeconds: number };

export async function hitRateLimit(key: string, max: number, windowMs: number): Promise<RateLimitResult> {
  const { rateLimits } = await collections();
  const now = new Date();
  const live = { $gt: ["$expiresAt", now] };
  const update = [
    {
      $set: {
        count: { $cond: [live, { $add: ["$count", 1] }, 1] },
        expiresAt: { $cond: [live, "$expiresAt", new Date(now.getTime() + windowMs)] },
      },
    },
  ];
  let doc;
  try {
    doc = await rateLimits.findOneAndUpdate({ _id: key }, update, { upsert: true, returnDocument: "after" });
  } catch (error) {
    // Two first attempts at once can both try to insert; the second one retries as an update.
    if ((error as { code?: number }).code !== 11000) throw error;
    doc = await rateLimits.findOneAndUpdate({ _id: key }, update, { returnDocument: "after" });
  }
  if (!doc) throw new Error("Rate limit counter missing");
  if (doc.count <= max) return { ok: true };
  return { ok: false, retryInSeconds: Math.max(1, Math.ceil((doc.expiresAt.getTime() - now.getTime()) / 1000)) };
}

/** Checks several limits; all are counted, and the longest wait wins. */
export async function hitRateLimits(limits: [key: string, max: number, windowMs: number][]): Promise<RateLimitResult> {
  const results = await Promise.all(limits.map((l) => hitRateLimit(...l)));
  const waits = results.flatMap((r) => (r.ok ? [] : [r.retryInSeconds]));
  return waits.length ? { ok: false, retryInSeconds: Math.max(...waits) } : { ok: true };
}

export async function resetRateLimit(key: string) {
  const { rateLimits } = await collections();
  await rateLimits.deleteOne({ _id: key });
}

/** "Please wait 3 minutes" style text for a rate-limit message. */
export function waitText(seconds: number) {
  if (seconds < 90) return `${seconds} seconds`;
  const minutes = Math.ceil(seconds / 60);
  return `${minutes} minutes`;
}

export const MINUTE_MS = 60_000;
export const HOUR_MS = 60 * MINUTE_MS;
