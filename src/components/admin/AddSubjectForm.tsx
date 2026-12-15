"use client";

import { useActionState } from "react";
import { addExamSubjectAction } from "@/app/admin/actions";
import { Select } from "@/components/forms/Field";
import { initialFormState } from "@/components/forms/form-state";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { SUBJECTS, type SubjectId } from "@/lib/subjects";

export function AddSubjectForm({ exam, available }: { exam: string; available: SubjectId[] }) {
  const [state, action] = useActionState(addExamSubjectAction, initialFormState);
  if (!available.length) return <p className="text-[13px] text-muted">Every subject is already added.</p>;
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="exam" value={exam} />
      <label htmlFor="add-subject" className="sr-only">
        Subject to add
      </label>
      <Select id="add-subject" name="subject" className="min-h-11 w-[220px] text-[14px]" defaultValue="">
        <option value="" disabled>
          Choose a subject
        </option>
        {available.map((s) => (
          <option key={s} value={s}>
            {SUBJECTS[s].name}
          </option>
        ))}
      </Select>
      <SubmitButton compact pendingLabel="Adding…">
        Add subject
      </SubmitButton>
      {state.error && <p role="alert" className="w-full text-[12.5px] text-danger">{state.error}</p>}
    </form>
  );
}
