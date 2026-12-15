import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthHeading, BackLink, FormSkeleton } from "@/components/auth/AuthParts";
import { DevCodeNotice, Notice } from "@/components/forms/Notice";
import { getEmailCodeStatus } from "@/lib/auth/email-code";
import { getPendingEmail } from "@/lib/auth/pending-email";
import { VerifyForm } from "./VerifyForm";

export const metadata: Metadata = { title: "Enter the code – LessonLive" };

export default function VerifyPage() {
  return (
    <>
      <BackLink href="/login" />
      <Suspense fallback={<FormSkeleton rows={2} />}>
        <VerifyEntry />
      </Suspense>
      <Notice tone="plain">
        Never share this code with anyone, even someone who says they are from
        LessonLive.
      </Notice>
    </>
  );
}

async function VerifyEntry() {
  const email = await getPendingEmail();
  if (!email) redirect("/login");
  const status = await getEmailCodeStatus(email);

  return (
    <>
      <AuthHeading title="Enter the code">
        We emailed a 6-digit code to <b className="text-ink">{email}</b>. Check
        your spam folder if it is not in your inbox.
      </AuthHeading>
      <DevCodeNotice code={status?.devCode} />
      <VerifyForm resendInSeconds={status?.resendInSeconds ?? 0} />
    </>
  );
}
