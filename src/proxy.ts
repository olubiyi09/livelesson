import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Quick check before signed-in pages load: no session cookie means straight
 * to the log-in page, without rendering anything. This only looks for the
 * cookie; the pages still check the session properly themselves.
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/onboarding/:path*",
    "/dashboard/:path*",
    "/classes/:path*",
    "/notes/:path*",
    "/account/:path*",
    "/subscribe/:path*",
    "/payment/:path*",
    "/catchup",
    "/pay/test",
    "/admin/:path*",
    "/staff",
    "/staff/password",
    "/staff/timetable",
    "/staff/notes",
    "/staff/students",
  ],
};
