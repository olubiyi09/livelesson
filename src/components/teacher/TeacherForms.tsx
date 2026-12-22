"use client";

import { useActionState, useState } from "react";
import { requestClassAction, saveClassLinkAction } from "@/app/staff/actions";
import { Field, FormError, Select, TextInput } from "@/components/forms/Field";
import { initialFormState, type FormState } from "@/components/forms/form-state";
import { ScheduleFields } from "@/components/forms/ScheduleFields";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { EXAMS } from "@/lib/exams";
import { SUBJECTS, type SubjectId } from "@/lib/subjects";

export function Feedback({ state }: { state: Pick<FormState, "error" | "notice"> }) {
  return (
    <>
      <FormError message={state.error} />
      {state.notice && (
        <p role="status" className="rounded-xl border border-brand-border bg-brand-soft p-3 text-[13.5px] text-body-on-soft">
          {state.notice}
        </p>
      )}
    </>
  );
}

export type LinkOption = { id: string; label: string; link?: string };

/** Choose a class and paste its meeting link. The link is used every week. */
export function ClassLinkForm({ classes, selected }: { classes: LinkOption[]; selected?: string }) {
  const [state, action] = useActionState(saveClassLinkAction, initialFormState);
  const [classId, setClassId] = useState(selected ?? classes[0]?.id ?? "");
  const e = state.fieldErrors ?? {};
  const current = classes.find((c) => c.id === classId);
  // After a save, show what was saved until another class is chosen.
  const savedLink = state.values?.classId === classId ? (state.values.link as string) : undefined;

  return (
    <form action={action} className="flex flex-col gap-3.5">
      <Field id="l-class" label="Class" error={e.classId}>
        <Select id="l-class" name="classId" value={classId} onChange={(ev) => setClassId(ev.target.value)} error={e.classId}>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="l-link" label="Class link" error={e.link} hint="Zoom, Google Meet, Liveboard… The same link is used every week.">
        <TextInput
          key={classId}
          id="l-link"
          name="link"
          type="url"
          inputMode="url"
          defaultValue={savedLink ?? current?.link ?? ""}
          placeholder="https://"
          error={e.link}
          hasHint
          required
        />
      </Field>
      <Feedback state={state} />
      <SubmitButton pendingLabel="Saving…">Save class link</SubmitButton>
    </form>
  );
}

/** Ask the admin for a new weekly class. */
export function RequestClassForm({ subjects }: { subjects: SubjectId[] }) {
  const [state, action] = useActionState(requestClassAction, initialFormState);
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};

  return (
    <form action={action} key={state.notice ?? "request"} className="flex flex-col gap-3.5">
      <div className="grid grid-cols-2 gap-3">
        <Field id="r-subject" label="Subject" error={e.subject}>
          <Select id="r-subject" name="subject" defaultValue={(v.subject as string) ?? subjects[0]} error={e.subject}>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {SUBJECTS[s].name}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="r-exam" label="For" error={e.exam}>
          <Select id="r-exam" name="exam" defaultValue={(v.exam as string) ?? "JAMB"} error={e.exam}>
            {EXAMS.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <ScheduleFields
        prefix="r"
        weekday={(v.weekday as string) ?? "1"}
        time={(v.time as string) ?? "17:00"}
        duration={(v.duration as string) ?? "60"}
        errors={e}
      />
      <Feedback state={state} />
      <SubmitButton pendingLabel="Sending…" variant="secondary">
        Send to the admin
      </SubmitButton>
    </form>
  );
}
