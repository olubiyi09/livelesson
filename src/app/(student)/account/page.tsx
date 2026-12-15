import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signOutAction } from "@/app/(auth)/login/actions";
import { FormSkeleton } from "@/components/auth/AuthParts";
import { EmailRemindersSwitch } from "@/components/student/EmailRemindersSwitch";
import { ExamChips, channelLabel, initials } from "@/components/student/parts";
import { PageBody, PageHeader } from "@/components/student/StudentHeader";
import { ButtonLink, buttonClasses } from "@/components/ui/Button";
import { Icon, icons } from "@/components/ui/Icon";
import { formatNaira } from "@/lib/packages";
import { getStudent } from "@/lib/student/context";
import { getPackage, getPaymentHistory, getReminderSettings, termUsedPercent } from "@/lib/student/data";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Account – LessonLive" };

export default function AccountPage() {
  return (
    <>
      <PageHeader>
        <h1 className="text-[22px]">
          <span className="lg:hidden">Me</span>
          <span className="hidden lg:inline">Account</span>
        </h1>
      </PageHeader>
      <Suspense fallback={<div className="p-6"><FormSkeleton rows={4} /></div>}>
        <Account />
      </Suspense>
    </>
  );
}

async function Account() {
  const { user, profile, subscription, now } = await getStudent();
  const [history, reminders, renewPkg] = await Promise.all([
    getPaymentHistory(user.id),
    getReminderSettings(user.id),
    subscription ? getPackage(subscription.packageId) : null,
  ]);
  const used = subscription ? termUsedPercent(subscription, now) : 0;
  const details = [profile.classLevel, profile.state, profile.phone].filter(Boolean).join(" · ");

  return (
    <PageBody narrow>
      <section className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4">
        <span aria-hidden="true" className="grid size-14 flex-none place-items-center rounded-full bg-brand-soft font-display text-[18px] font-semibold text-brand-dark">
          {initials(profile.name)}
        </span>
        <div className="min-w-0">
          <h2 className="text-[18px]">{profile.name}</h2>
          <p className="text-[12.5px] text-muted">{details}</p>
          <p className="truncate text-[12.5px] text-muted">{user.email}</p>
          {subscription && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <ExamChips exams={subscription.exams} />
            </div>
          )}
        </div>
      </section>

      <section id="subscription" className="flex scroll-mt-4 flex-col gap-2 rounded-2xl border border-brand-border bg-brand-soft p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xs font-semibold tracking-[0.08em] text-brand-dark uppercase">Subscription</h2>
          <span className="text-[13px] font-semibold text-brand-dark">{subscription ? "Active" : "None"}</span>
        </div>
        {subscription ? (
          <>
            <b className="font-display text-[20px] font-semibold">{subscription.packageName}</b>
            <p className="text-[13.5px] text-body-on-soft">Expires {formatDate(subscription.expiresAt!)} · one payment for the term</p>
            <div className="h-2 overflow-hidden rounded-full bg-white" role="progressbar" aria-label="Term used" aria-valuenow={used} aria-valuemin={0} aria-valuemax={100}>
              <i className="block h-full rounded-full bg-brand" style={{ width: `${used}%` }} />
            </div>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {renewPkg?.active && renewPkg.price ? (
                <ButtonLink href={`/packages/${renewPkg._id}/pay`}>Renew</ButtonLink>
              ) : (
                <span />
              )}
              <ButtonLink href="/packages" variant="secondary">
                See packages
              </ButtonLink>
            </div>
          </>
        ) : (
          <>
            <p className="text-[13.5px] text-body-on-soft">You have not chosen a package yet.</p>
            <ButtonLink href="/packages" className="self-start">
              See packages
            </ButtonLink>
          </>
        )}
      </section>

      <section className="rounded-2xl border border-line bg-white p-4">
        <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
          <h2 className="text-[17px]">Payment history</h2>
          <span className="text-[12.5px] text-muted">Receipts</span>
        </div>
        {history.length === 0 ? (
          <p className="pt-3 text-[13px] text-muted">No payments yet.</p>
        ) : (
          history.map((p) => (
            <Link key={p._id} href={`/account/receipts/${p._id}`} className="flex items-center gap-3 border-b border-line py-3 last:border-b-0 last:pb-0 hover:bg-canvas/60">
              <span className="min-w-0 flex-1">
                <b className="block truncate">{p.packageName}</b>
                <span className="text-[12.5px] text-muted">
                  {formatDate(p.paidAt!)} · {channelLabel(p.channel)}
                </span>
              </span>
              <b>{formatNaira(p.amount)}</b>
              <Icon d={icons.download} className="size-5" />
              <span className="sr-only">Receipt</span>
            </Link>
          ))
        )}
      </section>

      <section className="divide-y divide-line rounded-2xl border border-line bg-white">
        <div className="flex min-h-14 items-center gap-3 px-4">
          <Icon d={icons.bell} className="size-5" />
          <span id="email-reminders-label" className="flex-1 font-semibold">
            Class reminders by email
          </span>
          <EmailRemindersSwitch on={reminders.emailReminders} labelledBy="email-reminders-label" />
        </div>
        <Link href="/packages" className="flex min-h-14 items-center gap-3 px-4 hover:bg-canvas/60">
          <Icon d={icons.notes} className="size-5" />
          <span className="flex-1 font-semibold">{subscription ? "My package" : "Packages"}</span>
          <Icon d={icons.chevronRight} className="size-5 text-muted" />
        </Link>
        <Link href="/help" className="flex min-h-14 items-center gap-3 px-4 hover:bg-canvas/60">
          <Icon d={icons.help} className="size-5" />
          <span className="flex-1 font-semibold">Help and FAQ</span>
          <Icon d={icons.chevronRight} className="size-5 text-muted" />
        </Link>
      </section>

      <form action={signOutAction}>
        <button type="submit" className={buttonClasses({ variant: "secondary", className: "w-full" })}>
          Log out
        </button>
      </form>
    </PageBody>
  );
}
