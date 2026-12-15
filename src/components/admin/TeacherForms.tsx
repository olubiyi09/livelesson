"use client";

import { useActionState } from "react";
import { inviteTeacherAction, resetTeacherPasswordAction } from "@/app/admin/actions";
import { CheckOption } from "@/components/forms/CheckOption";
import { Field, FormError, TextInput } from "@/components/forms/Field";
import { initialFormState } from "@/components/forms/form-state";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { Icon, icons } from "@/components/ui/Icon";
import { SUBJECTS, type SubjectId } from "@/lib/subjects";

export function InviteTeacherForm({ subjects }: { subjects: SubjectId[] }) {
  const [state, action] = useActionState(inviteTeacherAction, initialFormState);
  const v = state.values ?? {};
  const chosen = new Set((v.subjects as string[] | undefined) ?? []);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={action} key={state.notice ? `ok-${state.notice}` : "form"} className="flex flex-col gap-3.5">
      <div>
        <h2 className="text-[17px]">Add a teacher</h2>
        <p className="text-[13px] text-muted">Enter their email. We send them a temporary password.</p>
      </div>
      <Field id="t-name" label="Full name" error={errors.name}>
        <TextInput id="t-name" name="name" error={errors.name} defaultValue={v.name as string} placeholder="e.g. Mr. Ade Johnson" autoComplete="off" />
      </Field>
      <Field id="t-email" label="Email" error={errors.email}>
        <TextInput id="t-email" name="email" type="email" error={errors.email} defaultValue={v.email as string} placeholder="teacher@example.com" autoComplete="off" />
      </Field>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-[13px] font-semibold">Subjects they teach</legend>
        <div className="grid max-h-[260px] grid-cols-2 gap-2 overflow-y-auto pr-1">
          {subjects.map((s) => (
            <CheckOption key={s} name="subjects" value={s} defaultChecked={chosen.has(s)} className="min-h-11 text-[13px]">
              {SUBJECTS[s].name}
            </CheckOption>
          ))}
        </div>
        {errors.subjects && <p className="text-[12.5px] font-medium text-danger">{errors.subjects}</p>}
      </fieldset>
      <FormError message={state.error} />
      {state.notice && (
        <p role="status" className="rounded-xl border border-brand-border bg-brand-soft p-3 text-[13.5px] break-words text-body-on-soft">
          {state.notice}
        </p>
      )}
      <SubmitButton pendingLabel="Sending…">Send invite</SubmitButton>
      <p className="flex items-start gap-2.5 rounded-xl border border-brand-border bg-brand-soft p-3 text-[13px] text-body-on-soft">
        <Icon d={icons.info} className="mt-0.5 size-4 flex-none text-brand-dark" />
        They are asked to set a new password the first time they log in. Adding an existing teacher&apos;s email updates their subjects.
      </p>
    </form>
  );
}

/** "Reset password" or "Resend invite" in a teacher's row. */
export function ResetPasswordButton({ userId, label }: { userId: string; label: string }) {
  const [state, action] = useActionState(resetTeacherPasswordAction, initialFormState);
  return (
    <form action={action} className="flex flex-col items-start gap-1.5">
      <input type="hidden" name="userId" value={userId} />
      <SubmitButton compact variant="secondary" pendingLabel="Working…">
        {label}
      </SubmitButton>
      {state.notice && (
        <p role="status" className="max-w-[260px] text-[12.5px] break-words text-brand-dark">
          {state.notice}
        </p>
      )}
      {state.error && (
        <p role="alert" className="text-[12.5px] text-danger">
          {state.error}
        </p>
      )}
    </form>
  );
}
