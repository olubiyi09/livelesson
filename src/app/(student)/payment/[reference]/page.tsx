import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FormSkeleton } from "@/components/auth/AuthParts";
import { AutoRefresh } from "@/components/student/AutoRefresh";
import { paidWithLabel } from "@/components/student/parts";
import { PageBody } from "@/components/student/StudentHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Icon, icons } from "@/components/ui/Icon";
import { formatNaira } from "@/lib/packages";
import { recordIfFailed } from "@/lib/payments/checkout";
import { getStudent } from "@/lib/student/context";
import { getPayment } from "@/lib/student/data";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Payment – LiveLesson" };

/** Where students land after paying: the result of one payment. */
export default function PaymentResultPage({ params }: PageProps<"/payment/[reference]">) {
  return (
    <Suspense fallback={<div className="p-6"><FormSkeleton rows={4} /></div>}>
      <PaymentResult params={params} />
    </Suspense>
  );
}

async function PaymentResult({ params }: Pick<PageProps<"/payment/[reference]">, "params">) {
  const { reference } = await params;
  const { user, now } = await getStudent();
  let payment = await getPayment(user.id, reference);
  if (!payment) notFound();

  // Only Paystack's webhook marks a payment paid. Until it arrives the page
  // shows "Confirming" and checks again; a payment Paystack says failed is shown as failed.
  if (payment.status === "pending" && payment.provider === "paystack") {
    await recordIfFailed(user.id, reference);
    payment = (await getPayment(user.id, reference))!;
  }

  if (payment.status === "paid") {
    const startsLater = payment.startsAt! > now;
    const rows: [string, string][] = [
      ["Package", `${payment.packageName} package`],
      ["Includes", "All exams and subjects"],
      ["Paid with", paidWithLabel(payment)],
      ["Date", formatDate(payment.paidAt!)],
      ...(startsLater ? ([["Starts", formatDate(payment.startsAt!)]] as [string, string][]) : []),
      ["Active until", formatDate(payment.expiresAt!)],
    ];
    return (
      <Result
        icon={icons.check}
        tone="success"
        title="Payment received"
        body={
          startsLater
            ? `Your renewal is paid. It starts on ${formatDate(payment.startsAt!)}, when your current subscription ends.`
            : `Your ${payment.packageName} package is active. Your timetable is ready.`
        }
      >
        <section className="w-full rounded-2xl border border-line bg-white px-4">
          <div className="flex items-center justify-between gap-3 border-b border-line py-3">
            <h2 className="text-xs font-semibold tracking-[0.08em] text-muted uppercase">Receipt</h2>
            <span className="text-[12.5px] text-muted">No. {payment._id}</span>
          </div>
          <dl className="divide-y divide-line">
            {rows.map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3 py-3 text-[14px]">
                <dt className="text-muted">{label}</dt>
                <dd className="text-right font-semibold">{value}</dd>
              </div>
            ))}
            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="font-semibold">Total</dt>
              <dd className="font-display text-[22px] font-semibold">{formatNaira(payment.amount)}</dd>
            </div>
          </dl>
        </section>
        <div className="grid w-full gap-3 sm:grid-cols-2">
          <ButtonLink href={`/account/receipts/${payment._id}`} variant="secondary" className="order-2 sm:order-1">
            <Icon d={icons.download} className="size-5" />
            Download receipt
          </ButtonLink>
          <ButtonLink href="/dashboard" className="order-1 sm:order-2">
            Go to my dashboard
          </ButtonLink>
        </div>
      </Result>
    );
  }

  if (payment.status === "pending") {
    return (
      <Result
        icon={icons.clock}
        tone="waiting"
        title="Confirming your payment"
        body="We are waiting for Paystack to confirm it. A bank transfer or USSD payment can take a few minutes. If money left your account, do not pay again: your subscription starts as soon as it is confirmed, and this page updates by itself."
      >
        <AutoRefresh />
        <div className="grid w-full gap-3 sm:grid-cols-2">
          <ButtonLink href={`/payment/${payment._id}`} prefetch={false}>
            Check again
          </ButtonLink>
          <ButtonLink href="/dashboard" variant="secondary">
            Go to my dashboard
          </ButtonLink>
        </div>
      </Result>
    );
  }

  return (
    <Result
      icon={icons.close}
      tone="failed"
      title="The payment did not go through"
      body="You have not been charged. You can try again, or choose another way to pay."
    >
      <div className="grid w-full gap-3 sm:grid-cols-2">
        <ButtonLink href="/subscribe/pay">Try again</ButtonLink>
        <ButtonLink href="/dashboard" variant="secondary">
          Go to my dashboard
        </ButtonLink>
      </div>
    </Result>
  );
}

const toneClasses = {
  success: "bg-brand text-white",
  waiting: "bg-sun-soft text-sun-ink",
  failed: "bg-danger-soft text-danger",
};

function Result({
  icon,
  tone,
  title,
  body,
  children,
}: {
  icon: string;
  tone: keyof typeof toneClasses;
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <PageBody>
      <div className="mx-auto flex w-full max-w-[560px] flex-col items-center gap-4 py-4 text-center lg:py-6">
        <span aria-hidden="true" className={`grid size-[72px] place-items-center rounded-full ${toneClasses[tone]}`}>
          <Icon d={icon} className="size-9" />
        </span>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[28px]">{title}</h1>
          <p className="text-muted">{body}</p>
        </div>
        {children}
      </div>
    </PageBody>
  );
}
