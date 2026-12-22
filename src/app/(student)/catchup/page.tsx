import type { Metadata } from "next";
import { Suspense } from "react";
import { FormSkeleton } from "@/components/auth/AuthParts";
import { NoPackageNotice } from "@/components/student/NoPackageNotice";
import { PageBody, PageHeader } from "@/components/student/StudentHeader";
import { buttonClasses } from "@/components/ui/Button";
import { Icon, icons } from "@/components/ui/Icon";
import { CATCHUP_URL } from "@/lib/site";
import { getStudent } from "@/lib/student/context";

export const metadata: Metadata = { title: "CatchUp Edu – LiveLesson" };

/** CatchUp Edu is a separate site; this page sends subscribed students there. */
export default function CatchUpPage() {
  return (
    <>
      <PageHeader>
        <h1 className="text-[22px]">CatchUp Edu</h1>
      </PageHeader>
      <Suspense
        fallback={
          <PageBody narrow>
            <FormSkeleton rows={2} />
          </PageBody>
        }
      >
        <CatchUp />
      </Suspense>
    </>
  );
}

/** Checks the session here, on the server: proxy.ts only looks for a cookie. */
async function CatchUp() {
  const { subscription } = await getStudent();
  if (!subscription) {
    return (
      <PageBody narrow>
        <NoPackageNotice what="CatchUp Edu" />
      </PageBody>
    );
  }
  return (
    <PageBody narrow>
      <section className="flex flex-col items-start gap-3 rounded-2xl border border-line bg-white p-5">
        <h2 className="text-[20px]">Practise past questions</h2>
        <p className="text-muted">
          CatchUp Edu has JAMB, WAEC, NECO and GCE past questions with answers, so you can practise between classes. It opens
          in a new tab.
        </p>
        {CATCHUP_URL ? (
          <a href={CATCHUP_URL} target="_blank" rel="noopener" className={buttonClasses()}>
            Open CatchUp Edu
            <Icon d={icons.external} className="size-5" />
          </a>
        ) : (
          <p className="rounded-xl bg-sun-soft p-3 text-[13.5px] text-sun-ink">The CatchUp Edu link is coming soon.</p>
        )}
      </section>
    </PageBody>
  );
}
