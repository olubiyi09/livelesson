import { connection, NextResponse, type NextRequest } from "next/server";
import { getCurrentUser, isStaff, nextStepPath } from "@/lib/auth/users";
import { isSameOrigin } from "@/lib/request";
import { getActiveSubscription, getClass, joinState, recordJoin } from "@/lib/student/data";

/**
 * The Join button (a form that POSTs here). Checks the request came from
 * LiveLesson, that the student's package covers the class and the link is
 * open, records attendance, then sends them to the teacher's link.
 */
export async function POST(request: NextRequest, { params }: RouteContext<"/classes/[id]/go">) {
  await connection();
  const { id } = await params;
  // 303: the browser follows with a GET, not a second POST.
  const back = (path: string) => NextResponse.redirect(new URL(path, request.url), 303);

  if (!isSameOrigin(request)) return back(`/classes/${encodeURIComponent(id)}`);
  const user = await getCurrentUser();
  if (!user) return back("/login");
  if (isStaff(user)) return back(nextStepPath(user));

  const now = new Date();
  const [cls, sub] = await Promise.all([getClass(id, now), getActiveSubscription(user.id, now)]);
  if (!cls || !sub) return back("/classes");
  if (joinState(cls, now) !== "open" || !cls.link || !/^https?:\/\//i.test(cls.link)) return back(`/classes/${id}`);

  await recordJoin(user.id, cls);
  return NextResponse.redirect(cls.link, 303);
}

/** Old links and bookmarks: a GET changes nothing and shows the class page. */
export async function GET(request: NextRequest, { params }: RouteContext<"/classes/[id]/go">) {
  const { id } = await params;
  return NextResponse.redirect(new URL(`/classes/${encodeURIComponent(id)}`, request.url));
}
