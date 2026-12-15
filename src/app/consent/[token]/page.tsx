import { WHATSAPP_SUPPORT_URL } from "@/lib/site";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { FormSkeleton } from "@/components/auth/AuthParts";
import { DevCodeNotice } from "@/components/forms/Notice";
import { Logo } from "@/components/site/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { CheckItem } from "@/components/ui/Icon";
import { getConsentView } from "@/lib/auth/users";
import { ConsentForm } from "./ConsentForm";

export const metadata: Metadata = {
  title: "Parent or guardian consent – LessonLive",
  // Personal links: keep them out of search engines.
  robots: { index: false, follow: false },
};

/** The page a parent opens from the text message. */
export default function ConsentPage({ params }: PageProps<"/consent/[token]">) {
  return (
    <main className="flex min-h-screen justify-center px-4 pt-6 pb-10 sm:items-center sm:py-12">
      <div className="flex w-full max-w-[420px] flex-col gap-5">
        <Logo />
        <Suspense fallback={<FormSkeleton rows={4} />}>
          <ConsentEntry params={params} />
        </Suspense>
      </div>
    </main>
  );
}

const kept = [
  "Name, class, state and phone number",
  "Class attendance and practice scores",
  "Payments you make for the subscription",
];

async function ConsentEntry({ params }: Pick<PageProps<"/consent/[token]">, "params">) {
  const { token } = await params;
  await connection(); // reads the database and the clock per request
  const view = await getConsentView(token);

  if (view.state === "invalid") {
    return (
      <>
        <h1 className="text-[28px]">This link no longer works</h1>
        <p className="text-muted">
          Links expire after 7 days, and sending a new link replaces the old
          one. Ask your child to tap &ldquo;Send the link again&rdquo; on their
          phone, then open the newest text message.
        </p>
        <ButtonLink href={WHATSAPP_SUPPORT_URL} variant="secondary" className="min-h-14 w-full text-base">
          WhatsApp support
        </ButtonLink>
      </>
    );
  }

  if (view.state === "given") {
    return (
      <>
        <Chip>Consent given</Chip>
        <h1 className="text-[28px]">Thank you</h1>
        <p className="text-muted">
          {view.studentFirstName} can now join live classes. You will get a
          weekly summary of attendance and scores, and you can pay for the plan
          from your own phone.
        </p>
        <ButtonLink href="/" className="min-h-14 w-full text-base">
          Learn about LessonLive
        </ButtonLink>
      </>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <Chip tone="yellow">Parent or guardian consent</Chip>
        <h1 className="text-[28px]">{view.studentFirstName} wants to join</h1>
        <p className="text-muted">
          {view.studentName}, {view.classLevel}, wants to join LessonLive live
          classes for their exams. Nigerian law asks for your consent before we
          process a child&apos;s data.
        </p>
      </div>

      <Card className="flex flex-col gap-2.5">
        <h2 className="text-[15px]">What we keep</h2>
        <ul className="flex flex-col gap-2 text-[13px]">
          {kept.map((k) => (
            <CheckItem key={k} iconClassName="size-4 text-ink">
              {k}
            </CheckItem>
          ))}
        </ul>
        <p className="text-[13px] text-muted">
          You can see this data and withdraw consent at any time.
        </p>
      </Card>

      <DevCodeNotice code={view.devCode} />
      <ConsentForm
        token={token}
        firstName={view.studentFirstName}
        phoneDisplay={view.phoneDisplay}
        resendInSeconds={view.resendInSeconds}
      />
    </>
  );
}
