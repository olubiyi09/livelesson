"use client";

import { useActionState } from "react";
import { Field, FormError, TextInput } from "@/components/forms/Field";
import { initialFormState } from "@/components/forms/form-state";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { googleAction, sendCodeAction } from "./actions";

/** Google's "G" mark in its brand colours. */
function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="size-5">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59A14.5 14.5 0 0 1 9.5 24c0-1.59.28-3.14.76-4.59l-7.98-6.19A23.94 23.94 0 0 0 0 24c0 3.77.9 7.35 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export function LoginForm({ initialError }: { initialError?: string }) {
  const [googleState, googleFormAction] = useActionState(googleAction, initialFormState);
  const [state, formAction] = useActionState(sendCodeAction, initialFormState);

  return (
    <div className="flex flex-col gap-6">
      <form action={googleFormAction} className="flex flex-col gap-3">
        <SubmitButton variant="secondary" pendingLabel="Opening Google…">
          <GoogleLogo />
          Continue with Google
        </SubmitButton>
        <FormError message={googleState.error ?? initialError} />
      </form>

      <div className="flex items-center gap-3" aria-hidden="true">
        <hr className="flex-1 border-line" />
        <span className="text-xs text-muted">or use your email</span>
        <hr className="flex-1 border-line" />
      </div>

      <form action={formAction} className="flex flex-col gap-6" noValidate>
        <Field
          id="email"
          label="Email"
          error={state.fieldErrors?.email}
          hint="We email you a 6-digit code. We also send class reminders and receipts here. No password needed."
        >
          <TextInput
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="name@gmail.com"
            defaultValue={(state.values?.email as string) ?? ""}
            error={state.fieldErrors?.email}
            hasHint
            required
          />
        </Field>
        <FormError message={state.error} />
        <SubmitButton pendingLabel="Sending code…">Send code</SubmitButton>
      </form>
    </div>
  );
}
