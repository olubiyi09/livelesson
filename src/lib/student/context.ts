import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { hasConsent, isStaff, nextStepPath, requireUser } from "@/lib/auth/users";
import { getActiveSubscription } from "./data";

/**
 * The signed-in student and their active subscription, read once per request.
 * Sends anyone who is not a signed-up student to where they belong.
 */
export const getStudent = cache(async () => {
  const user = await requireUser();
  if (isStaff(user) || !user.profile) redirect(nextStepPath(user));
  if (nextStepPath(user) !== "/dashboard") redirect(nextStepPath(user));
  const now = new Date();
  const subscription = await getActiveSubscription(user.id, now);
  return {
    user,
    profile: user.profile,
    firstName: user.profile.name.split(" ")[0],
    subscription,
    consentGiven: hasConsent(user),
    now,
  };
});
