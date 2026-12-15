"use client";

import { useActionState, useState } from "react";
import { saveAnnouncementAction } from "@/app/admin/actions";
import { CheckOption } from "@/components/forms/CheckOption";
import { Field, FormError, Select, TextInput, inputClasses } from "@/components/forms/Field";
import { initialFormState } from "@/components/forms/form-state";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { Icon, icons } from "@/components/ui/Icon";
import { EXAMS, type ExamCode } from "@/lib/exams";

type Counts = { allStudents: number; teachers: number; studentsByExam: Record<ExamCode, number> };

export function AnnouncementForm({ counts, emailReady }: { counts: Counts; emailReady: boolean }) {
  const [state, action] = useActionState(saveAnnouncementAction, initialFormState);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [students, setStudents] = useState(true);
  const [teachers, setTeachers] = useState(false);
  const [exam, setExam] = useState<"" | ExamCode>("");
  const [email, setEmail] = useState(true);
  const e = state.fieldErrors ?? {};
  // After a send or a saved draft the form remounts empty: clear the preview too.
  const [seenNotice, setSeenNotice] = useState(state.notice);
  if (state.notice !== seenNotice) {
    setSeenNotice(state.notice);
    setTitle("");
    setBody("");
  }

  const studentCount = students ? (exam ? counts.studentsByExam[exam] : counts.allStudents) : 0;
  const people = studentCount + (teachers ? counts.teachers : 0);

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_340px] xl:items-start">
      <form
        action={action}
        key={state.notice ?? "new"}
        className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-4"
      >
        <h2 className="text-[17px]">New announcement</h2>
        <Field id="a-title" label="Title" error={e.title}>
          <TextInput id="a-title" name="title" defaultValue={state.values?.title as string} error={e.title} maxLength={80} onChange={(ev) => setTitle(ev.target.value)} placeholder="e.g. Class time change" />
        </Field>
        <Field id="a-body" label="Message" error={e.body}>
          <textarea
            id="a-body"
            name="body"
            rows={4}
            maxLength={2000}
            defaultValue={state.values?.body as string}
            onChange={(ev) => setBody(ev.target.value)}
            aria-invalid={e.body ? true : undefined}
            className={`${inputClasses} py-3`}
          />
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-semibold">Send to</legend>
          <div className="flex flex-wrap gap-2">
            <CheckOption name="audience" value="students" checked={students} onChange={(ev) => setStudents(ev.target.checked)}>
              Students
            </CheckOption>
            <CheckOption name="audience" value="parents" disabled title="Parents give a phone number, not an email. SMS is not set up yet.">
              Parents (needs SMS)
            </CheckOption>
            <CheckOption name="audience" value="teachers" checked={teachers} onChange={(ev) => setTeachers(ev.target.checked)}>
              Teachers
            </CheckOption>
          </div>
          {e.audience && <p className="mt-1 text-[12.5px] font-medium text-danger">{e.audience}</p>}
        </fieldset>
        <Field id="a-exam" label="Limit to exam" hint="Only students whose active package includes this exam.">
          <Select id="a-exam" name="exam" value={exam} onChange={(ev) => setExam(ev.target.value as "" | ExamCode)} disabled={!students}>
            <option value="">All students</option>
            {EXAMS.map((x) => (
              <option key={x} value={x}>
                {x} only
              </option>
            ))}
          </Select>
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-semibold">Send by</legend>
          <div className="flex flex-wrap gap-2">
            <CheckOption name="inApp" defaultChecked>
              In-app
            </CheckOption>
            <CheckOption name="email" checked={email} onChange={(ev) => setEmail(ev.target.checked)}>
              Email
            </CheckOption>
          </div>
          {e.channels && <p className="mt-1 text-[12.5px] font-medium text-danger">{e.channels}</p>}
        </fieldset>
        <FormError message={state.error} />
        {state.notice && (
          <p role="status" className="rounded-xl border border-brand-border bg-brand-soft p-3 text-[13.5px] text-body-on-soft">
            {state.notice}
          </p>
        )}
        <div className="flex flex-col gap-3 rounded-xl border border-brand-border bg-brand-soft p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13.5px] text-body-on-soft">
            <b>
              {people} {people === 1 ? "person" : "people"}
            </b>{" "}
            {email ? "will receive this by email" : "will see this"}
            {email && !emailReady && " once email is set up"}.
          </p>
          <div className="flex gap-2">
            <SubmitButton compact variant="secondary" name="intent" value="draft" pendingLabel="Saving…">
              Save draft
            </SubmitButton>
            <SubmitButton compact name="intent" value="send" pendingLabel="Sending…">
              Send now
            </SubmitButton>
          </div>
        </div>
      </form>

      <section aria-label="Preview" className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4">
        <h2 className="text-[11.5px] font-semibold tracking-[0.08em] text-muted uppercase">Preview</h2>
        <div className="flex flex-col gap-2 rounded-xl border border-line bg-canvas/60 p-4">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-brand-soft text-brand-dark">
              <Icon d={icons.megaphone} className="size-4" />
            </span>
            <b className="text-[14px]">{title || "Your title"}</b>
          </div>
          <p className="text-[13.5px] whitespace-pre-line text-muted">{body || "Your message shows here as students will see it."}</p>
        </div>
      </section>
    </div>
  );
}
