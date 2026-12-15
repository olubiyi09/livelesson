"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { savePackageAction } from "@/app/admin/actions";
import { CheckOption } from "@/components/forms/CheckOption";
import { Field, FormError, Select, TextInput } from "@/components/forms/Field";
import { initialFormState } from "@/components/forms/form-state";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { buttonClasses } from "@/components/ui/Button";
import { PERIODS } from "@/lib/admin/periods";
import { EXAMS, type ExamCode } from "@/lib/exams";
import { ARTS_SET, SCIENCE_SET, SUBJECTS, SUBJECT_IDS, type SubjectId } from "@/lib/subjects";

export type PackageFormValues = {
  id?: string;
  name: string;
  exams: ExamCode[];
  subjects: SubjectId[];
  price: string;
  period: string;
  active: boolean;
};

/** New, edit or duplicate a package. Subjects on offer follow the exams chosen. */
export function PackageForm({
  initial,
  mode,
  examSubjects,
}: {
  initial: PackageFormValues;
  mode: "new" | "edit" | "duplicate";
  examSubjects: Record<ExamCode, SubjectId[]>;
}) {
  const [state, action] = useActionState(savePackageAction, initialFormState);
  const [exams, setExams] = useState<ExamCode[]>(initial.exams);
  const [subjects, setSubjects] = useState<SubjectId[]>(initial.subjects);
  const [active, setActive] = useState(initial.active);
  const errors = state.fieldErrors ?? {};

  // Subjects offered by any chosen exam (all subjects until an exam is chosen), plus any already ticked.
  const offered = exams.length ? new Set(exams.flatMap((e) => examSubjects[e])) : new Set(SUBJECT_IDS);
  const shown = SUBJECT_IDS.filter((s) => offered.has(s) || subjects.includes(s));
  const pick = (set: SubjectId[]) => setSubjects(set.filter((s) => offered.has(s)));
  const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

  return (
    <form action={action} className="flex flex-col gap-4">
      {mode === "edit" && <input type="hidden" name="id" value={initial.id} />}
      <div>
        <h2 className="text-[17px]">{mode === "edit" ? `Edit ${initial.name}` : "New package"}</h2>
        <p className="text-[13px] text-muted">Students see this on their dashboard and subscribe to it.</p>
      </div>
      <Field id="p-name" label="Package name" error={errors.name}>
        <TextInput id="p-name" name="name" defaultValue={initial.name} error={errors.name} placeholder="e.g. JAMB Science" maxLength={60} />
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-semibold">Exams included</legend>
        <div className="grid grid-cols-2 gap-2">
          {EXAMS.map((e) => (
            <CheckOption key={e} name="exams" value={e} checked={exams.includes(e)} onChange={() => setExams(toggle(exams, e))}>
              {e}
            </CheckOption>
          ))}
        </div>
        {errors.exams && <p className="mt-1 text-[12.5px] font-medium text-danger">{errors.exams}</p>}
      </fieldset>
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-semibold">Subjects included</legend>
        <div className="mb-2 flex flex-wrap gap-2">
          {[
            ["All subjects", [...offered]],
            ["Science set", SCIENCE_SET],
            ["Arts set", ARTS_SET],
          ].map(([label, set]) => (
            <button key={label as string} type="button" onClick={() => pick(set as SubjectId[])} className={buttonClasses({ variant: "secondary", size: "sm" })}>
              {label as string}
            </button>
          ))}
        </div>
        <div className="grid max-h-[340px] grid-cols-2 gap-2 overflow-y-auto pr-1">
          {shown.map((s) => (
            <CheckOption key={s} name="subjects" value={s} checked={subjects.includes(s)} onChange={() => setSubjects(toggle(subjects, s))} className="text-[13px]">
              {SUBJECTS[s].name}
            </CheckOption>
          ))}
        </div>
        {errors.subjects && <p className="mt-1 text-[12.5px] font-medium text-danger">{errors.subjects}</p>}
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <Field id="p-price" label="Price (₦)" error={errors.price}>
          <TextInput id="p-price" name="price" inputMode="numeric" defaultValue={initial.price} error={errors.price} placeholder="15000" />
        </Field>
        <Field id="p-period" label="Valid for" error={errors.period}>
          <Select id="p-period" name="period" defaultValue={initial.period}>
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl border-[1.5px] border-brand-border bg-brand-soft px-3.5 font-semibold text-brand-dark">
        Show to students
        <input type="checkbox" name="active" checked={active} onChange={(e) => setActive(e.target.checked)} className="peer sr-only" />
        <span aria-hidden="true" className="relative h-7 w-11 rounded-full bg-line-strong transition-colors peer-checked:bg-brand peer-focus-visible:ring-3 peer-focus-visible:ring-sky/40 after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4" />
      </label>
      <FormError message={state.error} />
      {state.notice && (
        <p role="status" className="rounded-xl border border-brand-border bg-brand-soft p-3 text-[13.5px] text-body-on-soft">
          {state.notice}
        </p>
      )}
      <div className="flex gap-3">
        <Link href="/admin/packages" className={buttonClasses({ variant: "secondary" })}>
          Discard
        </Link>
        <SubmitButton compact pendingLabel="Saving…">
          Save package
        </SubmitButton>
      </div>
      <p className="text-[12.5px] text-muted">Changes apply to new purchases only. People who already subscribed keep what they paid for.</p>
    </form>
  );
}
