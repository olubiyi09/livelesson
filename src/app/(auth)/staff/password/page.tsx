import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthHeading, FormSkeleton, MobileLogo } from "@/components/auth/AuthParts";
import { isStaff, nextStepPath, requireUser } from "@/lib/auth/users";
import { SetPasswordForm } from "./SetPasswordForm";

export const metadata: Metadata = { title: "Set a new password – LessonLive" };

export default function SetPasswordPage() {
  return (
    <>
      <MobileLogo />
      <AuthHeading title="Set a new password">
        This is your first log in, so choose your own password. You can change
        it later in your account.
      </AuthHeading>
      <Suspense fallback={<FormSkeleton rows={2} />}>
        <SetPasswordEntry />
      </Suspense>
    </>
  );
}

async function SetPasswordEntry() {
  const user = await requireUser();
  // Only for staff on their first log-in, while the temporary password is still set.
  if (!isStaff(user) || !user.mustChangePassword) redirect(nextStepPath(user));
  return <SetPasswordForm />;
}
