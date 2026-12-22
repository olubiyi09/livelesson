import type { Metadata } from "next";
import { Suspense } from "react";
import { ActiveSwitch } from "@/components/admin/ActiveSwitch";
import { AdminBody, AdminHeader, Card, Skeleton } from "@/components/admin/parts";
import { SubscriptionForm } from "@/components/admin/SubscriptionForm";
import { ExamChips } from "@/components/student/parts";
import { Chip } from "@/components/ui/Chip";
import { getAdmin } from "@/lib/admin/context";
import { countActiveSubscribers } from "@/lib/admin/data";
import { periodValue } from "@/lib/admin/periods";
import { EXAMS } from "@/lib/exams";
import { formatNaira } from "@/lib/packages";
import { getPlan } from "@/lib/plan";

export const metadata: Metadata = { title: "Subscription – LiveLesson admin" };

export default function AdminSubscriptionPage({ searchParams }: PageProps<"/admin/subscription">) {
  return (
    <>
      <AdminHeader
        title="Subscription"
        intro="Students buy one package: All-in-One. It covers every exam and subject. Set its price, how long it lasts, and whether students can subscribe."
      />
      <Suspense fallback={<Skeleton />}>
        <Subscription searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Subscription({ searchParams }: Pick<PageProps<"/admin/subscription">, "searchParams">) {
  const { now } = await getAdmin();
  const { saved } = await searchParams;
  const [plan, subscribers] = await Promise.all([getPlan(), countActiveSubscribers(now)]);

  return (
    <AdminBody>
      <div className="grid gap-4 xl:grid-cols-[1fr_420px] xl:items-start">
        <div className="flex flex-col gap-3">
          {saved && (
            <p role="status" className="rounded-2xl border border-brand-border bg-brand-soft p-4 text-[14px] text-body-on-soft">
              <b>{plan.name} package</b> saved.
            </p>
          )}
          <Card className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-[17px]">{plan.name} package</h2>
              <ActiveSwitch name={plan.name} active={plan.active} />
            </div>
            <div className="flex flex-wrap gap-1.5">
              <ExamChips exams={[...EXAMS]} />
              <Chip tone="stone">All subjects</Chip>
            </div>
            <div className="flex flex-wrap items-end justify-between gap-2">
              <b className="font-display text-[24px] font-semibold">{plan.price ? formatNaira(plan.price) : "No price yet"}</b>
              <span className="text-[13px] text-muted">
                Valid for {plan.periodLabel} · {subscribers} active {subscribers === 1 ? "subscriber" : "subscribers"}
              </span>
            </div>
            {!plan.price && (
              <p className="text-[13px] text-muted">Students cannot subscribe until you set a price.</p>
            )}
          </Card>
        </div>
        <Card className="xl:sticky xl:top-4">
          <SubscriptionForm
            key={`${plan.updatedAt?.getTime() ?? 0}`}
            initial={{
              name: plan.name,
              price: plan.price ? String(plan.price) : "",
              period: periodValue(plan.durationDays),
              active: plan.active,
            }}
          />
        </Card>
      </div>
    </AdminBody>
  );
}
