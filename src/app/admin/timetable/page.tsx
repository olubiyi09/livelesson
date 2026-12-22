import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { decideRequestAction, deleteClassAction, publishTimetableAction } from "@/app/admin/actions";
import { AdminBody, AdminHeader, Card, Skeleton, StatusChip, TabLinks } from "@/components/admin/parts";
import { AddClassForm, EditClassForm } from "@/components/admin/TimetableForms";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { buttonClasses } from "@/components/ui/Button";
import { getAdmin } from "@/lib/admin/context";
import { findClashes, getAdminClass, getExamSubjects, getWeeklyClasses, listPendingRequests, listTeachers } from "@/lib/admin/data";
import { WEEKDAYS, clockValue, formatClock, isWeekday, weekdayName, weekdayOf, weeklyLabel } from "@/lib/classes";
import type { ClassDoc } from "@/lib/db/collections";
import { EXAMS, isExamCode, type ExamCode } from "@/lib/exams";
import { SUBJECTS } from "@/lib/subjects";
import { formatTime } from "@/lib/time";

export const metadata: Metadata = { title: "Timetable – LiveLesson admin" };

export default function TimetablePage({ searchParams }: PageProps<"/admin/timetable">) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Timetable searchParams={searchParams} />
    </Suspense>
  );
}

const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`;

async function Timetable({ searchParams }: Pick<PageProps<"/admin/timetable">, "searchParams">) {
  await getAdmin();
  const params = await searchParams;
  const exam: ExamCode | undefined = typeof params.exam === "string" && isExamCode(params.exam) ? params.exam : undefined;
  const selectedId = typeof params.class === "string" ? params.class : undefined;

  const [classes, teachers, examSubjects, requests, selected] = await Promise.all([
    getWeeklyClasses(exam),
    listTeachers(),
    getExamSubjects(),
    listPendingRequests(),
    selectedId ? getAdminClass(selectedId) : null,
  ]);
  const clashes = findClashes(exam ? await getWeeklyClasses() : classes);
  const drafts = classes.filter((c) => c.published === false).length;

  // Monday to Saturday; Sunday only when a class is on it.
  const gridDays = classes.some((c) => c.weekday === 7) ? WEEKDAYS : WEEKDAYS.slice(0, 6);
  const hours = classes.map((c) => Math.floor(c.startMinute / 60));
  const first = Math.min(16, ...hours);
  const last = Math.max(19, ...hours);
  const rows = Array.from({ length: last - first + 1 }, (_, i) => first + i);

  const link = (next: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    const merged = { exam, ...next };
    for (const [k, v] of Object.entries(merged)) if (v) q.set(k, v);
    const s = q.toString();
    return s ? `/admin/timetable?${s}` : "/admin/timetable";
  };
  const offered = [...new Set(EXAMS.flatMap((e) => examSubjects[e].subjects))];

  return (
    <>
      <AdminHeader title="Timetable builder">
        <div className="flex flex-wrap items-center gap-3">
          <TabLinks
            label="Exam"
            tabs={[{ href: link({ exam: undefined, class: undefined }), label: "All", active: !exam }].concat(
              EXAMS.map((e) => ({ href: link({ exam: e, class: undefined }), label: e, active: exam === e })),
            )}
          />
          <form action={publishTimetableAction}>
            <SubmitButton compact pendingLabel="Publishing…" disabled={!drafts}>
              {drafts ? `Publish timetable (${drafts} draft${drafts === 1 ? "" : "s"})` : "Timetable published"}
            </SubmitButton>
          </form>
        </div>
      </AdminHeader>
      <AdminBody>
        {/* minmax(0,1fr) and min-w-0 let the week grid scroll inside its card instead of widening the page. */}
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
          <Card className="flex min-w-0 flex-col gap-3">
            <div>
              <h2 className="text-[16px]">Every week</h2>
              <p className="text-[13px] text-muted">Each class repeats on its day every week until you delete it.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] table-fixed border-separate border-spacing-1.5">
                <thead>
                  <tr>
                    <th className="w-14" />
                    {gridDays.map((d) => (
                      <th key={d.value} scope="col" className="pb-1 text-[12.5px] font-semibold text-muted">
                        {d.long}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((h) => (
                    <tr key={h}>
                      <th scope="row" className="pt-2 align-top text-[12px] font-semibold whitespace-nowrap text-muted">
                        {hourLabel(h)}
                      </th>
                      {gridDays.map((d) => {
                        const here = classes.filter((c) => c.weekday === d.value && Math.floor(c.startMinute / 60) === h);
                        return (
                          <td key={d.value} className={`h-[84px] rounded-xl align-top ${here.length ? "" : "border border-dashed border-line-strong/60"}`}>
                            <div className="flex flex-col gap-1">
                              {here.map((c) => (
                                <ClassCell key={String(c._id)} cls={c} clash={clashes.get(String(c._id))} href={link({ class: String(c._id) })} selected={selectedId === String(c._id)} />
                              ))}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-muted">
              <li className="flex items-center gap-1.5"><i className="size-3 rounded bg-brand-soft" /> Published</li>
              <li className="flex items-center gap-1.5"><i className="size-3 rounded border border-dashed border-brand bg-white" /> Draft (students cannot see it yet)</li>
              <li className="flex items-center gap-1.5"><i className="size-3 rounded bg-danger-soft" /> Clash: same teacher or same exam at the same time</li>
            </ul>
          </Card>

          <div className="flex flex-col gap-4">
            {selected && isWeekday(selected.weekday) ? (
              <Card className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[17px]">{SUBJECTS[selected.subject].name}</h2>
                    <p className="text-[13px] text-muted">
                      {selected.exams.join(" + ")} · {selected.teacherName}
                      <br />
                      {weeklyLabel(selected)}
                    </p>
                  </div>
                  {selected.published === false ? <StatusChip tone="yellow">Draft</StatusChip> : <StatusChip tone="green">Published</StatusChip>}
                </div>
                {clashes.get(String(selected._id)) && (
                  <p className="rounded-xl bg-danger-soft p-3 text-[13px] text-danger">
                    Clashes with{" "}
                    {clashes
                      .get(String(selected._id))!
                      .map((o) => `${SUBJECTS[o.subject].name} (${o.exams.join(" + ")}, ${o.teacherName}, ${formatClock(o.startMinute)})`)
                      .join("; ")}
                    .
                  </p>
                )}
                <EditClassForm
                  key={String(selected._id)}
                  id={String(selected._id)}
                  topic={selected.topic}
                  link={selected.link}
                  weekday={selected.weekday}
                  time={clockValue(selected.startMinute)}
                  duration={selected.durationMinutes}
                />
                <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                  <form action={deleteClassAction}>
                    <input type="hidden" name="id" value={String(selected._id)} />
                    <button type="submit" className={buttonClasses({ variant: "secondary", size: "sm" })}>
                      Delete this class (every week)
                    </button>
                  </form>
                </div>
                <Link href={link({ class: undefined })} className="text-[13px] font-semibold text-brand underline">
                  Close and add a class instead
                </Link>
              </Card>
            ) : (
              <Card>
                <AddClassForm subjects={offered} teachers={teachers.map((t) => ({ id: t.id, name: t.name, subjects: t.subjects }))} />
              </Card>
            )}

            <Card>
              <h2 className="border-b border-line pb-3 text-[17px]">Teacher requests</h2>
              {requests.length ? (
                requests.map((r) => (
                  <div key={String(r._id)} className="flex items-center gap-3 border-b border-line py-3 last:border-b-0">
                    <div className="min-w-0 flex-1">
                      <b className="block text-[14px]">
                        {SUBJECTS[r.subject].name} · {r.exam}
                      </b>
                      <span className="text-[12.5px] text-muted">
                        {r.teacherName} · every {weekdayName(weekdayOf(r.startsAt))}, {formatTime(r.startsAt)}
                      </span>
                    </div>
                    <form action={decideRequestAction} className="flex gap-1.5">
                      <input type="hidden" name="id" value={String(r._id)} />
                      <button type="submit" name="decision" value="decline" className="min-h-11 px-2 text-[13px] font-semibold text-muted underline">
                        Decline
                      </button>
                      <button type="submit" name="decision" value="approve" className={buttonClasses({ size: "sm" })}>
                        Approve
                      </button>
                    </form>
                  </div>
                ))
              ) : (
                <p className="pt-3 text-[13px] text-muted">No requests. Teachers will be able to ask for new class slots from their dashboard.</p>
              )}
            </Card>
          </div>
        </div>
      </AdminBody>
    </>
  );
}

function ClassCell({ cls, clash, href, selected }: { cls: ClassDoc; clash?: ClassDoc[]; href: string; selected: boolean }) {
  const draft = cls.published === false;
  const tone = clash
    ? "bg-danger-soft text-danger border-danger/50"
    : cls.exams.length > 1
      ? "bg-sky-soft border-transparent"
      : cls.exams[0] === "WAEC"
        ? "bg-sun-soft border-transparent"
        : "bg-brand-soft border-transparent";
  return (
    <Link
      href={href}
      scroll={false}
      className={`block rounded-xl border-[1.5px] p-2 text-[12px] leading-snug hover:border-ink ${tone} ${draft ? "border-dashed !border-brand" : ""} ${selected ? "ring-2 ring-ink" : ""}`}
    >
      <b className="block text-[12.5px]">
        {clash && "Clash: "}
        {SUBJECTS[cls.subject].short}
      </b>
      <span className={clash ? "" : "text-body-on-soft"}>
        {cls.exams.join(" + ")} · {cls.teacherName}
      </span>
      <span className="block text-muted">
        {formatClock(cls.startMinute)}
        {draft && " · draft"}
        {!cls.link && !draft && " · no link"}
      </span>
    </Link>
  );
}
