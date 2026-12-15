import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthHeading, FormSkeleton, StepProgress } from "@/components/auth/AuthParts";
import { SignedInAs } from "@/components/auth/SignedInAs";
import { DevCodeNotice, Notice } from "@/components/forms/Notice";
import { ResendCode } from "@/components/forms/ResendCode";
import { ButtonLink } from "@/components/ui/Button";
import { formatNigerianPhone } from "@/lib/validation";
import { getGuardianStatus, needsGuardian, nextStepPath, requireUser } from "@/lib/auth/users";
import { resendGuardianLinkAction } from "../actions";
import { GuardianForm } from "./GuardianForm";

export const metadata: Metadata = { title: "Parent or guardian consent – LessonLive" };

export default function GuardianPage({ searchParams }: PageProps<"/onboarding/guardian">) {
  return (
    <>
      <StepProgress step={2} total={2} backHref="/onboarding/profile" />
      <Suspense fallback={<FormSkeleton rows={3} />}>
        <GuardianEntry searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function GuardianEntry({ searchParams }: Pick<PageProps<"/onboarding/guardian">, "searchParams">) {
  const user = await requireUser();
  if (!user.profile || !needsGuardian(user)) redirect(nextStepPath(user));

  const status = await getGuardianStatus(user);
  if (status?.status === "given") redirect("/dashboard");
  const changing = (await searchParams).change === "1";
  const firstName = user.profile.name.split(" ")[0];

  if (!status || changing) {
    return (
      <>
        <AuthHeading title="Ask a parent or guardian to confirm">
          You are under 18, so Nigerian law asks a parent or guardian to agree
          before we keep your details. Enter their number and we will text them.
        </AuthHeading>
        <GuardianForm
          defaultPhone={status ? formatNigerianPhone(status.phone).replace("+234 ", "") : ""}
        />
        <Notice>
          Your parent sees what we keep (your name, class, state, attendance,
          scores and payments) and can withdraw consent at any time.
        </Notice>
        <SignedInAs email={user.email} />
      </>
    );
  }

  return (
    <>
      <AuthHeading title="Waiting for your parent or guardian">
        We texted a link to <b className="text-ink">{status.phoneDisplay}</b>.
        Ask them to open it and enter the code, {firstName}. You can look around
        your dashboard while you wait.
      </AuthHeading>
      <DevCodeNotice code={status.devCode} link={status.devLink} />
      <ButtonLink href="/dashboard" size="lg" className="w-full">
        Go to my dashboard
      </ButtonLink>
      <div className="flex items-start justify-between gap-4">
        <ResendCode
          action={resendGuardianLinkAction}
          initialSeconds={status.resendInSeconds}
          label="Send the link again"
        />
        <Link
          href="/onboarding/guardian?change=1"
          className="inline-flex min-h-11 items-center text-[13px] font-semibold text-brand hover:underline"
        >
          Use a different number
        </Link>
      </div>
      <Notice>
        You can pay for a package and join classes as soon as they confirm. If they do not have a
        smartphone, the code in the text message works on any phone that can
        open the link.
      </Notice>
    </>
  );
}
