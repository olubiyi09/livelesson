import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { signOutAction } from "@/app/(auth)/login/actions";
import { FormSkeleton } from "@/components/auth/AuthParts";
import { Logo } from "@/components/site/Logo";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { isStaff, nextStepPath, requireUser } from "@/lib/auth/users";

export const metadata: Metadata = { title: "Staff – LessonLive" };

/** Placeholder for teachers until the teacher dashboard is built. Admins go to /admin. */
export default function StaffHomePage() {
  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-page flex min-h-[72px] items-center justify-between">
          <Logo />
          <form action={signOutAction}>
            <button
              type="submit"
              className="inline-flex min-h-11 items-center rounded-xl border-[1.5px] border-line-strong bg-white px-3.5 text-sm font-semibold hover:border-ink"
            >
              Log out
            </button>
          </form>
        </div>
      </header>
      <main className="container-page flex max-w-[720px]! flex-col gap-5 py-10">
        <Suspense fallback={<FormSkeleton rows={3} />}>
          <StaffWelcome />
        </Suspense>
      </main>
    </>
  );
}

async function StaffWelcome() {
  const user = await requireUser();
  if (!isStaff(user) || user.mustChangePassword || user.role === "admin") redirect(nextStepPath(user));

  return (
    <>
      <Chip>Teacher</Chip>
      <h1 className="text-[32px]">Welcome, {user.name}</h1>
      <Card className="flex flex-col gap-2">
        <p className="text-muted">
          Your classes, class links and notes will show here. This page is a placeholder until the teacher dashboard is built.
        </p>
      </Card>
    </>
  );
}
