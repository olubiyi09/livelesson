"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormError } from "@/components/forms/Field";
import { initialFormState } from "@/components/forms/form-state";
import { OtpInput } from "@/components/forms/OtpInput";
import { ResendCode } from "@/components/forms/ResendCode";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { resendCodeAction, verifyCodeAction } from "../actions";

export function VerifyForm({ resendInSeconds }: { resendInSeconds: number }) {
  const [state, formAction] = useActionState(verifyCodeAction, initialFormState);

  return (
    <>
      <form action={formAction} className="flex flex-col gap-6">
        <OtpInput
          key={state.attempt ?? 0}
          label="6-digit code"
          autoFocus
          autoSubmit
          invalid={Boolean(state.error)}
          describedBy={state.error ? "code-error" : undefined}
        />
        <div id="code-error">
          <FormError message={state.error} />
        </div>
        <SubmitButton pendingLabel="Checking…">Verify and continue</SubmitButton>
      </form>

      <div className="flex items-start justify-between gap-4">
        <ResendCode action={resendCodeAction} initialSeconds={resendInSeconds} />
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center text-[13px] font-semibold text-brand hover:underline"
        >
          Wrong email?
        </Link>
      </div>
    </>
  );
}
