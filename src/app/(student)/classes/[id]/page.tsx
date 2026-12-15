import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink, FormSkeleton } from "@/components/auth/AuthParts";
import { NextClassCard } from "@/components/student/NextClassCard";
import { PageBody, PageHeader } from "@/components/student/StudentHeader";
import { buttonClasses } from "@/components/ui/Button";
import { Icon, icons } from "@/components/ui/Icon";
import { WHATSAPP_SUPPORT_URL } from "@/lib/site";
import { getStudent } from "@/lib/student/context";
import { coversClass, getClass } from "@/lib/student/data";

export const metadata: Metadata = { title: "Join class – LessonLive" };

export default function ClassPage({ params }: PageProps<"/classes/[id]">) {
  return (
    <Suspense fallback={<div className="p-6"><FormSkeleton rows={3} /></div>}>
      <ClassDetail params={params} />
    </Suspense>
  );
}

async function ClassDetail({ params }: Pick<PageProps<"/classes/[id]">, "params">) {
  const { id } = await params;
  const { subscription, now } = await getStudent();
  const cls = await getClass(id);
  if (!cls || !subscription || !coversClass(subscription, cls)) notFound();

  return (
    <>
      <PageHeader>
        <div className="flex items-center gap-3">
          <BackLink href="/classes" label="Back to classes" />
          <span className="font-display text-[20px] font-semibold">Join class</span>
        </div>
      </PageHeader>
      <PageBody narrow>
        <NextClassCard cls={cls} now={now} exams={subscription.exams} heading="h1" />
        <p className="text-[13.5px] text-muted">This opens your teacher&apos;s class link. We also email it to you before class.</p>

        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4">
          <h2 className="text-[17px]">If the Join button is missing</h2>
          <ul className="flex flex-col gap-2 text-[14px] text-body-on-soft">
            <li className="flex gap-2">
              <Icon d={icons.check} className="mt-0.5 size-4 flex-none text-brand" />
              It appears 15 minutes before class, once your teacher has shared the link.
            </li>
            <li className="flex gap-2">
              <Icon d={icons.check} className="mt-0.5 size-4 flex-none text-brand" />
              Check your email for the class link and reminder.
            </li>
            <li className="flex gap-2">
              <Icon d={icons.check} className="mt-0.5 size-4 flex-none text-brand" />
              Still stuck? Message us on WhatsApp.
            </li>
          </ul>
          <a href={WHATSAPP_SUPPORT_URL} className={buttonClasses({ variant: "secondary", className: "self-start" })}>
            WhatsApp support
          </a>
        </section>

        <p className="text-[13.5px] text-muted">
          After class, your teacher uploads the notes as a PDF. Find them under{" "}
          <Link href="/notes" className="font-semibold text-brand underline">
            Notes
          </Link>
          .
        </p>
      </PageBody>
    </>
  );
}
