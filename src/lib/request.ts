import "server-only";
import { headers } from "next/headers";

/**
 * The site's own address, e.g. https://lessonlive.ng, from BETTER_AUTH_URL.
 * Links in emails, text messages and the Paystack return address are built
 * from this, never from the request's Host or X-Forwarded-Host headers,
 * which a caller can set to anything.
 */
export function siteOrigin(): string {
  const configured = process.env.BETTER_AUTH_URL?.trim();
  if (configured) return new URL(configured).origin;
  if (process.env.NODE_ENV === "production") {
    throw new Error("BETTER_AUTH_URL is not set. Add it to the server environment (see web/README.md).");
  }
  return "http://localhost:3000";
}

/** Kept for existing callers: the same as siteOrigin(). */
export async function requestOrigin() {
  return siteOrigin();
}

/**
 * The visitor's IP address, for rate limits. Read from CLIENT_IP_HEADER when
 * set (use the header your host or proxy sets and overwrites, e.g.
 * "cf-connecting-ip" behind Cloudflare). Otherwise x-real-ip, then the first
 * address in x-forwarded-for (Vercel and most hosts overwrite both).
 * "unknown" when none is present, so those visitors share one limit.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  const custom = process.env.CLIENT_IP_HEADER?.trim().toLowerCase();
  const raw = (custom && h.get(custom)) || h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0];
  const ip = raw?.trim().slice(0, 64);
  return ip || "unknown";
}

/**
 * True when a state-changing request came from this site. Used by Route
 * Handlers that take a POST with the session cookie (Server Actions check
 * this themselves).
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return origin !== null && origin === siteOrigin();
}
