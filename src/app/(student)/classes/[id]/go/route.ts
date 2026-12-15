import { connection, NextResponse, type NextRequest } from "next/server";
import { getCurrentUser, isStaff, nextStepPath } from "@/lib/auth/users";
import { coversClass, getActiveSubscription, getClass, joinState, recordJoin } from "@/lib/student/data";

/**
 * The Join button. Checks the student's package covers the class and the
 * link is open, records attendance, then sends them to the teacher's link.
 */
export async function GET(request: NextRequest, { params }: RouteContext<"/classes/[id]/go">) {
  await connection();
  const { id } = await params;
  const back = (path: string) => NextResponse.redirect(new URL(path, request.url));

  const user = await getCurrentUser();
  if (!user) return back("/login");
  if (isStaff(user)) return back(nextStepPath(user));

  const now = new Date();
  const [cls, sub] = await Promise.all([getClass(id), getActiveSubscription(user.id, now)]);
  if (!cls || !sub || !coversClass(sub, cls)) return back("/classes");
  if (joinState(cls, now) !== "open" || !cls.link || !/^https?:\/\//i.test(cls.link)) return back(`/classes/${id}`);

  await recordJoin(user.id, cls._id);
  return NextResponse.redirect(cls.link);
}
