import { connection } from "next/server";
import { getAuth } from "@/lib/auth/auth";

/**
 * Better Auth's HTTP endpoints. Only the ones a browser must reach directly
 * are open: Google's return address (/api/auth/callback/google) and Better
 * Auth's error page. Everything else (email codes, password log-in, sign-out,
 * password reset, profile updates) is closed here and done through Server
 * Actions, which apply LiveLesson's own checks and rate limits. A Better Auth
 * endpoint added later stays closed until it is listed below.
 */
const OPEN_PATHS = new Set(["/api/auth/callback/google", "/api/auth/error"]);

function isOpen(request: Request) {
  const path = new URL(request.url).pathname.replace(/\/+$/, "");
  return OPEN_PATHS.has(path);
}

const notFound = () => new Response("Not Found", { status: 404 });

export async function GET(request: Request) {
  await connection(); // per request, never prerendered
  if (!isOpen(request)) return notFound();
  return getAuth().handler(request);
}

export async function POST(request: Request) {
  if (!isOpen(request)) return notFound();
  return getAuth().handler(request);
}
