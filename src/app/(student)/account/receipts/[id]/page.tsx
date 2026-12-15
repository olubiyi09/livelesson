import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink, FormSkeleton } from "@/components/auth/AuthParts";
import { Logo } from "@/components/site/Logo";
import { PrintButton } from "@/components/student/PrintButton";
import { paidWithLabel } from "@/components/student/parts";
import { PageBody, PageHeader } from "@/components/student/StudentHeader";
import { formatNaira } from "@/lib/packages";
import { getStudent } from "@/lib/student/context";
import { getReceipt } from "@/lib/student/data";
import { SUBJECTS } from "@/lib/subjects";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Receipt – LessonLive" };

export default function ReceiptPage({ params }: PageProps<"/account/receipts/[id]">) {
  return (
    <Suspense fallback={<div className="p-6"><FormSkeleton rows={4} /></div>}>
      <Receipt params={params} />
    </Suspense>
  );
}

async function Receipt({ params }: Pick<PageProps<"/account/receipts/[id]">, "params">) {
  const { id } = await params;
  const { user, profile } = await getStudent();
  const receipt = await getReceipt(user.id, id);
  if (!receipt) notFound();

  const rows: [string, string][] = [
    ["Receipt number", receipt._id],
    ["Date paid", formatDate(receipt.paidAt!)],
    ["Paid by", `${profile.name} (${user.email})`],
    ["Package", receipt.packageName],
    ["Exams", receipt.exams.join(", ")],
    ["Subjects", receipt.subjects.map((s) => SUBJECTS[s].name).join(", ")],
    ["Valid", `${formatDate(receipt.startsAt!)} to ${formatDate(receipt.expiresAt!)}`],
    ["Paid with", paidWithLabel(receipt)],
  ];

  return (
    <>
      <PageHeader>
        <div className="flex items-center gap-3 print:hidden">
          <BackLink href="/account" label="Back to account" />
          <span className="font-display text-[20px] font-semibold">Receipt</span>
        </div>
        <PrintButton />
      </PageHeader>
      <PageBody narrow>
        <article className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 print:border-0">
          <div className="flex items-start justify-between gap-3">
            <Logo />
            <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand-dark">Paid</span>
          </div>
          <h1 className="text-[22px]">Payment receipt</h1>
          <dl className="divide-y divide-line">
            {rows.map(([label, value]) => (
              <div key={label} className="grid gap-1 py-2.5 sm:grid-cols-[160px_1fr]">
                <dt className="text-[13px] text-muted">{label}</dt>
                <dd className="text-[14px] font-semibold break-words">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex items-center justify-between border-t-2 border-ink pt-3">
            <span className="font-semibold">Total paid</span>
            <b className="font-display text-[24px]">{formatNaira(receipt.amount)}</b>
          </div>
        </article>
      </PageBody>
    </>
  );
}
