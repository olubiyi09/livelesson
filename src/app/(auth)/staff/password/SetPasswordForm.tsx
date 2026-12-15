"use client";

import { useActionState } from "react";
import { Field, FormError, TextInput } from "@/components/forms/Field";
import { initialFormState } from "@/components/forms/form-state";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/roles";
import { setPasswordAction } from "../actions";

export function SetPasswordForm() {
  const [state, formAction] = useActionState(setPasswordAction, initialFormState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <Field
        id="password"
        label="New password"
        error={errors.password}
        hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
      >
        <TextInput
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          error={errors.password}
          hasHint
          required
        />
      </Field>
      <Field id="confirm" label="Confirm password" error={errors.confirm}>
        <TextInput
          id="confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          error={errors.confirm}
          required
        />
      </Field>
      <FormError message={state.error} />
      <SubmitButton pendingLabel="Saving…">Save and continue</SubmitButton>
    </form>
  );
}
