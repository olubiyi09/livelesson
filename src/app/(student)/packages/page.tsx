import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormSkeleton } from "@/components/auth/AuthParts";
import { PackageCard } from "@/components/student/PackageCard";
import { PageBody, PageHeader } from "@/components/student/StudentHeader";
import { buttonClasses } from "@/components/ui/Button";
import { Icon, icons } from "@/components/ui/Icon";
import { WHATSAPP_SUPPORT_URL } from "@/lib/site";
import { getStudent } from "@/lib/student/context";
import { listPackages } from "@/lib/student/data";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Packages – LessonLive" };

export default function PackagesPage() {
  return (
    <>
      <PageHeader>
        <div className="flex flex-col gap-1">
          <h1 className="text-[22px]">Packages</h1>
          <p className="text-[13px] text-muted">
            Pick the package that fits your exams. You get live classes and saved class notes for the listed subjects, plus
            access to CatchUp Edu to practise past questions.
          </p>
        </div>
      </PageHeader>
      <Suspense fallback={<div className="p-6"><FormSkeleton rows={4} /></div>}>
        <Packages />
      </Suspense>
    </>
  );
}

async function Packages() {
  const { subscription, consentGiven } = await getStudent();
  const packages = await listPackages();
  return (
    <PageBody>
      {subscription && (
        <p className="rounded-2xl border border-brand-border bg-brand-soft p-4 text-[13.5px] text-body-on-soft">
          Your {subscription.packageName} package runs until {formatDate(subscription.expiresAt!)}. A new payment starts when it
          ends, so you lose no days.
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
      {packages.length ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {packages.map((pkg) => (
            <PackageCard key={pkg._id} pkg={pkg} canPay={consentGiven} />
          ))}
        </div>
      ) : (
        <p className="rounded-2xl border border-line bg-white p-4 text-muted">Packages are on their way. Check back soon.</p>
      )}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2.5 text-[13.5px] text-muted">
          <Icon d={icons.lock} className="mt-0.5 size-4 flex-none" />
          Pay by card, bank transfer or USSD through Paystack. Your package starts as soon as payment is confirmed.
        </p>
        <a href={WHATSAPP_SUPPORT_URL} className={buttonClasses({ variant: "secondary", size: "sm", className: "flex-none" })}>
          Need help choosing?
        </a>
      </div>
    </PageBody>
  );
}
