import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cancelTestPaymentAction, payTestAction } from "@/app/(student)/actions";
import { channelLabel } from "@/components/student/parts";
import { FormSkeleton } from "@/components/auth/AuthParts";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { Logo } from "@/components/site/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { isProduction } from "@/lib/auth/crypto";
import { requireUser } from "@/lib/auth/users";
import { collections } from "@/lib/db/collections";
import { formatNaira } from "@/lib/packages";

export const metadata: Metadata = { title: "Test payment – LiveLesson", robots: { index: false } };

/**
 * Development only. Stands in for Paystack until PAYSTACK_SECRET_KEY is set,
 * so the whole subscribe flow can be tried without real money.
 */
export default function TestPaymentPage({ searchParams }: PageProps<"/pay/test">) {
  if (isProduction) notFound();
  return (
    <main id="main" className="grid min-h-screen place-items-center bg-canvas p-4">
      <div className="flex w-full max-w-[420px] flex-col gap-5 rounded-3xl border border-line bg-white p-6">
        <Logo />
        <Suspense fallback={<FormSkeleton rows={3} />}>
          <TestPayment searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function TestPayment({ searchParams }: Pick<PageProps<"/pay/test">, "searchParams">) {
  const user = await requireUser();
  const { reference } = await searchParams;
  const { subscriptions } = await collections();
  const sub =
    typeof reference === "string"
      ? await subscriptions.findOne({ _id: reference, userId: user.id, provider: "test" })
      : null;

  if (!sub || sub.status !== "pending") {
    return (
      <>
        <h1 className="text-[22px]">Nothing to pay</h1>
        <p className="text-muted">This payment link has expired or was already used.</p>
        <ButtonLink href={sub ? `/payment/${sub._id}` : "/subscribe"}>Continue</ButtonLink>
      </>
    );
  }

  return (
    <>
      <div className="rounded-xl border border-sun bg-sun-soft p-3 text-[13px] text-sun-ink">
        <b>Test payment.</b> This stands in for Paystack&apos;s secure page. Paystack is not connected yet (no PAYSTACK_SECRET_KEY), so no money moves. This page only appears in development.
      </div>
      <div>
        <h1 className="text-[22px]">{sub.packageName}</h1>
        <p className="text-muted">{user.email}</p>
      </div>
      <b className="font-display text-[32px]">{formatNaira(sub.amount)}</b>
      <form action={payTestAction}>
        <input type="hidden" name="reference" value={sub._id} />
        <SubmitButton pendingLabel="Paying…">
          Pay {formatNaira(sub.amount)} by {channelLabel(sub.channel).toLowerCase()}
        </SubmitButton>
      </form>
      <form action={cancelTestPaymentAction}>
        <input type="hidden" name="reference" value={sub._id} />
        <SubmitButton variant="secondary" pendingLabel="Cancelling…">
          Cancel (test a failed payment)
        </SubmitButton>
      </form>
    </>
  );
}
