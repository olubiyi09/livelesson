import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormSkeleton } from "@/components/auth/AuthParts";
import { PlanCard } from "@/components/student/PlanCard";
import { PageBody, PageHeader } from "@/components/student/StudentHeader";
import { buttonClasses } from "@/components/ui/Button";
import { Icon, icons } from "@/components/ui/Icon";
import { allOfferedSubjects } from "@/lib/exam-subjects";
import { getPlan } from "@/lib/plan";
import { WHATSAPP_SUPPORT_URL } from "@/lib/site";
import { getStudent } from "@/lib/student/context";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Subscribe – LiveLesson" };

export default function SubscribePage() {
  return (
    <>
      <PageHeader>
        <div className="flex flex-col gap-1">
          <h1 className="text-[22px]">Subscribe</h1>
          <p className="text-[13px] text-muted">
            One package covers every exam. You get live classes and saved class notes in every subject, plus access to CatchUp
            Edu to practise past questions.
          </p>
        </div>
      </PageHeader>
      <Suspense fallback={<div className="p-6"><FormSkeleton rows={4} /></div>}>
        <Subscribe />
      </Suspense>
    </>
  );
}

async function Subscribe() {
  const { subscription, consentGiven } = await getStudent();
  const [plan, subjects] = await Promise.all([getPlan(), allOfferedSubjects()]);
  return (
    <PageBody narrow>
      {subscription && (
        <p className="rounded-2xl border border-brand-border bg-brand-soft p-4 text-[13.5px] text-body-on-soft">
          Your {subscription.packageName} package runs until {formatDate(subscription.expiresAt!)}. If you renew now, the new
          payment starts when it ends, so you lose no days.
        </p>
      )}
      {!consentGiven && (
        <p className="rounded-2xl border border-brand-border bg-brand-soft p-4 text-[13.5px] text-body-on-soft">
          A parent or guardian needs to confirm your account before you can pay.{" "}
          <Link href="/onboarding/guardian" className="font-semibold text-brand underline">
            Send them the link
          </Link>
        </p>
      )}
      <PlanCard plan={plan} subjects={subjects} canPay={consentGiven} />
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2.5 text-[13.5px] text-muted">
          <Icon d={icons.lock} className="mt-0.5 size-4 flex-none" />
          Pay by card, bank transfer or USSD through Paystack. Your subscription starts as soon as Paystack confirms the payment.
        </p>
        <a href={WHATSAPP_SUPPORT_URL} className={buttonClasses({ variant: "secondary", size: "sm", className: "flex-none" })}>
          Need help?
        </a>
      </div>
    </PageBody>
  );
}
