"use client";

import { useActionState } from "react";
import { Field, FormError, Select, TextInput, PhonePrefix } from "@/components/forms/Field";
import { initialFormState } from "@/components/forms/form-state";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { CLASS_LEVELS, NIGERIAN_STATES } from "@/lib/exams";
import { saveProfileAction } from "../actions";

export type ProfileDefaults = {
  name: string;
  phone: string;
  classLevel: string;
  state: string;
  school: string;
  age: string;
};

export function ProfileForm({ defaults }: { defaults: ProfileDefaults }) {
  const [state, formAction] = useActionState(saveProfileAction, initialFormState);
  const errors = state.fieldErrors ?? {};
  // After a failed submit, show what was typed rather than the saved values.
  const v = (state.values as Partial<ProfileDefaults> | undefined) ?? defaults;
  // Remount the fields after each submit so they pick up the returned values.
  const formKey = JSON.stringify(state.values ?? null);

  return (
    <form key={formKey} action={formAction} className="flex flex-col gap-5" noValidate>
      <Field id="name" label="Full name" error={errors.name}>
        <TextInput id="name" name="name" autoComplete="name" defaultValue={v.name} error={errors.name} required />
      </Field>

      <Field
        id="phone"
        label="Phone or WhatsApp number"
        optional
        error={errors.phone}
        hint="Only used for WhatsApp support if you ask for it."
      >
        <div className="flex gap-2">
          <PhonePrefix />
          <TextInput
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="803 123 4567"
            defaultValue={v.phone}
            error={errors.phone}
            hasHint
          />
        </div>
      </Field>

      <Field
        id="age"
        label="Age"
        error={errors.age}
        hint="Under 18? We ask a parent or guardian to confirm after you sign up."
      >
        <TextInput
          id="age"
          name="age"
          type="number"
          inputMode="numeric"
          min={10}
          max={99}
          placeholder="17"
          defaultValue={v.age}
          error={errors.age}
          hasHint
          required
        />
      </Field>

      <Field id="classLevel" label="Class or level" error={errors.classLevel}>
        <Select id="classLevel" name="classLevel" defaultValue={v.classLevel} error={errors.classLevel} required>
          <option value="" disabled>
            Choose your class
          </option>
          {CLASS_LEVELS.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
      </Field>

      <Field id="state" label="State" error={errors.state}>
        <Select id="state" name="state" defaultValue={v.state} error={errors.state} required>
          <option value="" disabled>
            Choose your state
          </option>
          {NIGERIAN_STATES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
      </Field>

      <Field id="school" label="School" optional error={errors.school}>
        <TextInput id="school" name="school" placeholder="Name of your school" defaultValue={v.school} error={errors.school} />
      </Field>

      <FormError message={state.error} />
      <SubmitButton pendingLabel="Saving…">Go to my dashboard</SubmitButton>
    </form>
  );
}
