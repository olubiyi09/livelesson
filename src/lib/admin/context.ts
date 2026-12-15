import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { nextStepPath, requireUser } from "@/lib/auth/users";

/** The signed-in admin. Anyone else is sent to their own home page. */
export const getAdmin = cache(async () => {
  const user = await requireUser();
  if (user.role !== "admin" || user.mustChangePassword) redirect(nextStepPath(user));
  return { user, now: new Date() };
});
