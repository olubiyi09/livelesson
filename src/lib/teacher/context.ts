import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { nextStepPath, requireUser } from "@/lib/auth/users";

/**
 * The signed-in teacher, read once per request. Everyone else (students,
 * admins, teachers who still have a temporary password) is sent to their own
 * page. Every teacher page and action calls this before touching data.
 */
export const getTeacher = cache(async () => {
  const user = await requireUser();
  if (user.role !== "teacher" || user.mustChangePassword) redirect(nextStepPath(user));
  return { user, now: new Date() };
});
