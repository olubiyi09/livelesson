"use client";

import { useActionState } from "react";
import { Field, FormError, TextInput, PhonePrefix } from "@/components/forms/Field";
import { initialFormState } from "@/components/forms/form-state";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { sendGuardianLinkAction } from "../actions";

export function GuardianForm({ defaultPhone }: { defaultPhone: string }) {
  const [state, formAction] = useActionState(sendGuardianLinkAction, initialFormState);
  const error = state.fieldErrors?.guardianPhone;

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <Field
        id="guardianPhone"
        label="Parent or guardian's phone number"
        error={error}
        hint="We text them a link and a 6-digit code. It only takes them a minute."
      >
        <div className="flex gap-2">
          <PhonePrefix />
          <TextInput
            key={JSON.stringify(state.values ?? null)}
            id="guardianPhone"
            name="guardianPhone"
            type="tel"
            inputMode="tel"
            placeholder="802 555 0147"
            defaultValue={(state.values?.guardianPhone as string) ?? defaultPhone}
            error={error}
            hasHint
            required
          />
        </div>
      </Field>
      <FormError message={state.error} />
      <SubmitButton pendingLabel="Sending…">Send link</SubmitButton>
    </form>
  );
}
