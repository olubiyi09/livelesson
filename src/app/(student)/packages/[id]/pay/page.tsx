import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink, FormSkeleton } from "@/components/auth/AuthParts";
import { PayForm } from "@/components/student/PayForm";
import { ExamChips } from "@/components/student/parts";
import { PageBody, PageHeader } from "@/components/student/StudentHeader";
import { Chip } from "@/components/ui/Chip";
import { Icon, icons } from "@/components/ui/Icon";
import { formatNaira } from "@/lib/packages";
import { getStudent } from "@/lib/student/context";
import { getPackage } from "@/lib/student/data";
import { SUBJECTS } from "@/lib/subjects";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Payment – LessonLive" };

export default function PayPage({ params }: PageProps<"/packages/[id]/pay">) {
  return (
    <>
      <PageHeader>
        <div className="flex items-center gap-3">
          <BackLink href="/packages" label="Back to packages" />
          <h1 className="text-[22px]">Payment</h1>
        </div>
      </PageHeader>
      <Suspense fallback={<div className="p-6"><FormSkeleton rows={4} /></div>}>
        <Pay params={params} />
      </Suspense>
    </>
  );
}

const benefits = ["Live classes in your subjects", "Notes saved after every class", "Access to CatchUp Edu for past questions"];

async function Pay({ params }: Pick<PageProps<"/packages/[id]/pay">, "params">) {
  const { id } = await params;
  const { consentGiven, subscription } = await getStudent();
  const pkg = await getPackage(id);
  if (!pkg || !pkg.active) notFound();

  return (
    <PageBody>
      <div className="grid gap-4 lg:grid-cols-[1fr_520px] lg:items-start">
        <div className="flex flex-col gap-4">
          <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4">
            <h2 className="text-xs font-semibold tracking-[0.08em] text-muted uppercase">Your package</h2>
            <div className="flex items-start justify-between gap-3">
              <b className="font-display text-[18px] font-semibold">{pkg.name}</b>
              <div className="flex flex-wrap justify-end gap-1.5">
                <ExamChips exams={pkg.exams} />
              </div>
            </div>
            <ul aria-label="Subjects" className="flex flex-wrap gap-2">
              {pkg.subjects.map((s) => (
                <li key={s}>
                  <Chip tone="stone">{SUBJECTS[s].short}</Chip>
                </li>
              ))}
            </ul>
            <dl className="divide-y divide-line border-t border-line">
              <div className="flex items-center justify-between py-3 text-[14px]">
                <dt className="text-muted">Valid for</dt>
                <dd className="font-semibold">{pkg.periodLabel}</dd>
              </div>
              <div className="flex items-center justify-between pt-3">
                <dt className="font-semibold">Total</dt>
                <dd className="font-display text-[26px] font-semibold">{pkg.price ? formatNaira(pkg.price) : "Price coming soon"}</dd>
              </div>
            </dl>
          </section>
          <section className="hidden flex-col gap-2 rounded-2xl border border-line bg-white p-4 lg:flex">
            <h2 className="text-[15px] font-semibold">What you get</h2>
            <ul className="flex flex-col gap-2 text-[14px]">
              {benefits.map((b) => (
                <li key={b} className="flex items-center gap-2.5">
                  <Icon d={icons.check} className="size-4 text-brand" />
                  {b}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section aria-label="Pay" className="flex flex-col gap-4 lg:rounded-2xl lg:border lg:border-line lg:bg-white lg:p-4">
          {subscription && (
            <p className="rounded-xl border border-brand-border bg-brand-soft p-3.5 text-[13.5px] text-body-on-soft">
              Your {subscription.packageName} package runs until {formatDate(subscription.expiresAt!)}. This payment starts when
              it ends, so you lose no days.
            </p>
          )}
          {!consentGiven && (
            <p className="rounded-xl border border-brand-border bg-brand-soft p-3.5 text-[13.5px] text-body-on-soft">
              A parent or guardian needs to confirm your account before you can pay.{" "}
              <Link href="/onboarding/guardian" className="font-semibold text-brand underline">
                Send them the link
              </Link>
            </p>
          )}
          <PayForm
            packageId={pkg._id}
            priceLabel={pkg.price ? formatNaira(pkg.price) : ""}
            disabled={!consentGiven || !pkg.price}
          />
        </section>
      </div>
    </PageBody>
  );
}
