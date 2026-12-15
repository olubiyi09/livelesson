import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthHeading, FormSkeleton, StepProgress } from "@/components/auth/AuthParts";
import { SignedInAs } from "@/components/auth/SignedInAs";
import { formatNigerianPhone } from "@/lib/validation";
import { redirect } from "next/navigation";
import { isStaff, nextStepPath, requireUser } from "@/lib/auth/users";
import { ProfileForm } from "./ProfileForm";

export const metadata: Metadata = { title: "Tell us about you – LessonLive" };

export default function ProfilePage() {
  return (
    <>
      <StepProgress step={1} total={2} backHref="/" />
      <AuthHeading title="Tell us about you">
        A few details, then you go straight to your dashboard. You choose your
        exam package there.
      </AuthHeading>
      <Suspense fallback={<FormSkeleton rows={6} />}>
        <ProfileEntry />
      </Suspense>
    </>
  );
}

async function ProfileEntry() {
  const user = await requireUser();
  if (isStaff(user)) redirect(nextStepPath(user));
  const p = user.profile;

  return (
    <>
      <ProfileForm
        defaults={{
          // Google gives us the name, so most people only need to check it.
          name: p?.name ?? user.name ?? "",
          phone: p?.phone ? formatNigerianPhone(p.phone).replace("+234 ", "") : "",
          classLevel: p?.classLevel ?? "",
          state: p?.state ?? "",
          school: p?.school ?? "",
          age: p?.age ? String(p.age) : "",
        }}
      />
      <SignedInAs email={user.email} />
    </>
  );
}
