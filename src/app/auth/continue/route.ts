import { NextResponse, connection, type NextRequest } from "next/server";
import { getAuth } from "@/lib/auth/auth";
import { getSignupState, nextStepPath } from "@/lib/auth/users";

/** Where Google sends people back after signing in: on to their next sign-up step. */
export async function GET(request: NextRequest) {
  await connection(); // per request, never prerendered
  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session) {
    return NextResponse.redirect(new URL("/login?error=google", request.url));
  }
  const state = await getSignupState(session.user.id);
  return NextResponse.redirect(new URL(nextStepPath(state), request.url));
}
