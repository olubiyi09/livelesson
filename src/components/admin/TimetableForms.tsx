"use client";

import { useActionState } from "react";
import { addClassAction, updateClassAction } from "@/app/admin/actions";
import { CheckOption } from "@/components/forms/CheckOption";
import { Field, FormError, Select, TextInput } from "@/components/forms/Field";
import { initialFormState, type FormState } from "@/components/forms/form-state";
import { ScheduleFields } from "@/components/forms/ScheduleFields";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { EXAMS } from "@/lib/exams";
import { SUBJECTS, type SubjectId } from "@/lib/subjects";

function Feedback({ state }: { state: FormState }) {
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

export function AddClassForm({
  subjects,
  teachers,
}: {
  subjects: SubjectId[];
  teachers: { id: string; name: string; subjects: SubjectId[] }[];
}) {
  const [state, action] = useActionState(addClassAction, initialFormState);
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  const chosenExams = new Set((v.exams as string[] | undefined) ?? []);

  return (
    <form action={action} key={state.notice ?? "add"} className="flex flex-col gap-3.5">
      <h2 className="text-[17px]">Add a class</h2>
      <Field id="c-subject" label="Subject" error={e.subject}>
        <Select id="c-subject" name="subject" defaultValue={(v.subject as string) ?? ""} error={e.subject}>
          <option value="" disabled>
            Choose a subject
          </option>
          {subjects.map((s) => (
            <option key={s} value={s}>
              {SUBJECTS[s].name}
            </option>
          ))}
        </Select>
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-semibold">For students of</legend>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 xl:grid-cols-2">
          {EXAMS.map((x) => (
            <CheckOption key={x} name="exams" value={x} defaultChecked={chosenExams.has(x)} className="min-h-11 px-2 text-[13px]">
              {x}
            </CheckOption>
          ))}
        </div>
        {e.exams && <p className="mt-1 text-[12.5px] font-medium text-danger">{e.exams}</p>}
      </fieldset>
      <Field id="c-teacher" label="Teacher" error={e.teacherId} hint={!teachers.length ? "Add a teacher on the Teachers page first." : undefined}>
        <Select id="c-teacher" name="teacherId" defaultValue={(v.teacherId as string) ?? ""} error={e.teacherId} disabled={!teachers.length}>
          <option value="" disabled>
            Choose a teacher
          </option>
          {teachers.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
              {t.subjects.length ? ` (${t.subjects.map((s) => SUBJECTS[s].short).join(", ")})` : ""}
            </option>
          ))}
        </Select>
      </Field>
      <ScheduleFields
        prefix="c"
        weekday={(v.weekday as string) ?? "1"}
        time={(v.time as string) ?? "17:00"}
        duration={(v.duration as string) ?? "60"}
        errors={e}
      />
      <Field id="c-topic" label="Topic" optional hint="Shown every week, e.g. the course name.">
        <TextInput id="c-topic" name="topic" defaultValue={v.topic as string} placeholder="e.g. Mechanics" maxLength={80} hasHint />
      </Field>
      <Field id="c-link" label="Class link" optional error={e.link} hint="Used every week. The teacher can add it later.">
        <TextInput id="c-link" name="link" type="url" defaultValue={v.link as string} error={e.link} hasHint placeholder="https://meet.google.com/…" />
      </Field>
      <p className="text-[12.5px] text-muted">The class repeats every week until you delete it.</p>
      <Feedback state={state} />
      <SubmitButton pendingLabel="Adding…" disabled={!teachers.length}>
        Add to timetable
      </SubmitButton>
    </form>
  );
}

export function EditClassForm({
  id,
  topic,
  link,
  weekday,
  time,
  duration,
}: {
  id: string;
  topic: string;
  link?: string;
  weekday: number;
  time: string;
  duration: number;
}) {
  const [state, action] = useActionState(updateClassAction, initialFormState);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={id} />
      <ScheduleFields prefix="e" weekday={String(weekday)} time={time} duration={String(duration)} errors={e} />
      <Field id="e-topic" label="Topic" optional>
        <TextInput id="e-topic" name="topic" defaultValue={topic} maxLength={80} />
      </Field>
      <Field id="e-link" label="Class link" optional error={e.link}>
        <TextInput id="e-link" name="link" type="url" defaultValue={link} error={e.link} placeholder="https://meet.google.com/…" />
      </Field>
      <Feedback state={state} />
      <SubmitButton pendingLabel="Saving…">Save class</SubmitButton>
    </form>
  );
}
