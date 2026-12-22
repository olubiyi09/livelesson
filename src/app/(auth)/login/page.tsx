import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthHeading, FormSkeleton, MobileLogo } from "@/components/auth/AuthParts";
import { Notice } from "@/components/forms/Notice";
import { getCurrentUser, nextStepPath } from "@/lib/auth/users";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Log in or sign up – LiveLesson" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <MobileLogo />
      <AuthHeading title="Log in or sign up">
        Continue with Google, or use your email. No password needed.
      </AuthHeading>

      <Suspense fallback={<FormSkeleton rows={3} />}>
        <LoginEntry searchParams={searchParams} />
      </Suspense>

      <Notice>
        Under 18? After you sign in, we will ask for a parent or guardian&apos;s
        phone number to give consent.
      </Notice>

      <div className="flex flex-col items-center gap-2 text-center min-[860px]:items-start min-[860px]:text-left">
        <Link
          href="/login/help"
          className="inline-flex min-h-11 items-center font-semibold text-brand hover:underline"
        >
          Can’t get into your Google account?
        </Link>
        <p className="text-xs text-muted [&_a]:text-brand [&_a]:underline">
          Teacher or admin? <Link href="/staff/login">Log in here</Link>.
        </p>
        <p className="max-w-[300px] text-xs text-muted min-[860px]:max-w-none [&_a]:text-brand [&_a]:hover:underline">
          By continuing you accept the <Link href="/terms">Terms</Link> and{" "}
          <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </div>
    </>
  );
}

async function LoginEntry({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const user = await getCurrentUser();
  if (user) redirect(nextStepPath(user));
  const params = await searchParams;
  // Set by Better Auth when Google sign-in is cancelled, fails or is refused.
  // One message for every reason, so it never reveals whether an account
  // exists or belongs to staff (staff have the link below this form).
  const initialError = params.error ? "Google sign-in did not finish. Try again, or use your email." : undefined;
  return <LoginForm initialError={initialError} />;
}
