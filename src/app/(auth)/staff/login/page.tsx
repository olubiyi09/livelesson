import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthHeading, FormSkeleton, MobileLogo } from "@/components/auth/AuthParts";
import { getCurrentUser, nextStepPath } from "@/lib/auth/users";
import { StaffLoginForm } from "./StaffLoginForm";

export const metadata: Metadata = { title: "Teacher and admin log in – LiveLesson" };

export default function StaffLoginPage() {
  return (
    <>
      <MobileLogo />
      <AuthHeading title="Teacher and admin log in">
        Use the email and temporary password we sent you.
      </AuthHeading>
      <Suspense fallback={<FormSkeleton rows={2} />}>
        <StaffLoginEntry />
      </Suspense>
      <p className="text-xs text-muted [&_a]:text-brand [&_a]:underline">
        Student? <Link href="/login">Log in or sign up here</Link>.
      </p>
    </>
  );
}

async function StaffLoginEntry() {
  const user = await getCurrentUser();
  if (user) redirect(nextStepPath(user));
  return <StaffLoginForm />;
}
