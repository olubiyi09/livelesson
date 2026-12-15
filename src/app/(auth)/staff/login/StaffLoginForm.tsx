"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Field, FormError, TextInput } from "@/components/forms/Field";
import { initialFormState } from "@/components/forms/form-state";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { staffLoginAction } from "../actions";

export function StaffLoginForm() {
  const [state, formAction] = useActionState(staffLoginAction, initialFormState);
  const errors = state.fieldErrors ?? {};
  const email = (state.values?.email as string | undefined) ?? "";

  return (
    <form key={state.attempt ?? JSON.stringify(state.values ?? null)} action={formAction} className="flex flex-col gap-5" noValidate>
      <Field id="email" label="Email" error={errors.email}>
        <TextInput
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          defaultValue={email}
          error={errors.email}
          required
        />
      </Field>

      <div className="flex flex-col gap-1.5">
        <Field id="password" label="Password" error={errors.password}>
          <TextInput
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            error={errors.password}
            required
          />
        </Field>
        <Link href="/staff/forgot" className="self-start text-[12.5px] text-brand underline">
          Forgot your password?
        </Link>
      </div>

      <FormError message={state.error} />
      <SubmitButton pendingLabel="Logging in…">Log in</SubmitButton>
    </form>
  );
}
