"use client";

import Link from "next/link";
import { useActionState } from "react";
import { CheckOption } from "@/components/forms/CheckOption";
import { FormError } from "@/components/forms/Field";
import { initialFormState } from "@/components/forms/form-state";
import { OtpInput } from "@/components/forms/OtpInput";
import { ResendCode } from "@/components/forms/ResendCode";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { giveConsentAction, resendConsentCodeAction } from "./actions";

export function ConsentForm({
  token,
  firstName,
  phoneDisplay,
  resendInSeconds,
}: {
  token: string;
  firstName: string;
  phoneDisplay: string;
  resendInSeconds: number;
}) {
  const [state, formAction] = useActionState(
    giveConsentAction.bind(null, token),
    initialFormState,
  );

  return (
    <>
      <form action={formAction} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span id="consent-code-label" className="text-[13px] font-semibold">
            Enter the code we sent to {phoneDisplay}
          </span>
          <OtpInput
            key={state.attempt ?? 0}
            label={`Code sent to ${phoneDisplay}`}
            invalid={Boolean(state.error)}
          />
        </div>

        <CheckOption name="agree" value="yes" required className="min-h-16 items-start py-3 font-medium">
          <span className="text-[13px] [&_a]:text-brand [&_a]:underline">
            I am {firstName}&apos;s parent or guardian and I agree to the{" "}
            <Link href="/privacy">Privacy Policy</Link> and <Link href="/terms">Terms</Link>.
          </span>
        </CheckOption>

        <FormError message={state.error} />
        <SubmitButton pendingLabel="Saving…">Give consent</SubmitButton>
        <p className="text-center text-xs text-muted">
          Your consent and the time you gave it are recorded.
        </p>
      </form>
      <ResendCode
        action={resendConsentCodeAction.bind(null, token)}
        initialSeconds={resendInSeconds}
      />
    </>
  );
}
