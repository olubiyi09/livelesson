import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { removeExamSubjectAction, toggleRequiredSubjectAction } from "@/app/admin/actions";
import { AddSubjectForm } from "@/components/admin/AddSubjectForm";
import { AdminBody, AdminHeader, Card, Skeleton, StatusChip } from "@/components/admin/parts";
import { buttonClasses } from "@/components/ui/Button";
import { getAdmin } from "@/lib/admin/context";
import { getExamSubjects } from "@/lib/admin/data";
import { EXAMS, EXAM_NAMES, isExamCode } from "@/lib/exams";
import { SUBJECTS, SUBJECT_IDS } from "@/lib/subjects";

export const metadata: Metadata = { title: "Subjects – LiveLesson admin" };

export default function SubjectsPage({ searchParams }: PageProps<"/admin/subjects">) {
  return (
    <>
      <AdminHeader title="Subjects" intro="The subjects each exam offers. The All-in-One package includes all of them." />
      <Suspense fallback={<Skeleton />}>
        <Subjects searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Subjects({ searchParams }: Pick<PageProps<"/admin/subjects">, "searchParams">) {
  await getAdmin();
  const { exam: examParam } = await searchParams;
  const exam = typeof examParam === "string" && isExamCode(examParam) ? examParam : "JAMB";
  const all = await getExamSubjects();
  const current = all[exam];

  return (
    <AdminBody>
      <div className="grid gap-4 lg:grid-cols-[300px_1fr] lg:items-start">
        <Card>
          <h2 className="border-b border-line pb-3 text-[17px]">Exams</h2>
          <nav aria-label="Exams">
            {EXAMS.map((e) => (
              <Link
                key={e}
                href={`/admin/subjects?exam=${e}`}
                aria-current={e === exam ? "page" : undefined}
                className="flex min-h-12 items-center justify-between gap-3 border-b border-line px-1 font-semibold last:border-b-0 hover:bg-canvas/60 aria-[current=page]:text-brand-dark"
              >
                {EXAM_NAMES[e]}
                <StatusChip tone={e === exam ? "green" : "stone"}>{all[e].subjects.length} subjects</StatusChip>
              </Link>
            ))}
          </nav>
        </Card>
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <h2 className="text-[17px]">{exam} subjects</h2>
            <AddSubjectForm exam={exam} available={SUBJECT_IDS.filter((s) => !current.subjects.includes(s))} />
          </div>
          <ul>
            {current.subjects.map((s) => {
              const required = current.required.includes(s);
              return (
                <li key={s} className="flex flex-wrap items-center gap-3 border-b border-line py-3 last:border-b-0">
                  <b className="flex-1">{SUBJECTS[s].name}</b>
                  {required && <StatusChip tone="green">Required</StatusChip>}
                  <form action={toggleRequiredSubjectAction}>
                    <input type="hidden" name="exam" value={exam} />
                    <input type="hidden" name="subject" value={s} />
                    <button type="submit" className="min-h-11 px-2 text-[13px] font-semibold text-muted underline hover:text-ink">
                      {required ? "Make optional" : "Make required"}
                    </button>
                  </form>
                  <form action={removeExamSubjectAction}>
                    <input type="hidden" name="exam" value={exam} />
                    <input type="hidden" name="subject" value={s} />
                    <button type="submit" className={buttonClasses({ variant: "secondary", size: "sm" })} aria-label={`Remove ${SUBJECTS[s].name}`}>
                      Remove
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
          {!current.subjects.length && <p className="pt-3 text-[13px] text-muted">No subjects yet. Add one above.</p>}
          <p className="mt-3 text-[12.5px] text-muted">
            Removing a subject only stops it being offered from now on. Classes and notes that already use it are not changed.
          </p>
        </Card>
      </div>
    </AdminBody>
  );
}
