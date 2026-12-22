import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { cancelRequestAction } from "@/app/staff/actions";
import { AdminBody, AdminHeader, Card, Skeleton, StatusChip } from "@/components/admin/parts";
import { classTitle } from "@/components/student/parts";
import { LinkStatus } from "@/components/teacher/parts";
import { ClassLinkForm, RequestClassForm } from "@/components/teacher/TeacherForms";
import { WEEKDAYS, formatClock, weekdayName, weekdayOf } from "@/lib/classes";
import type { ClassDoc } from "@/lib/db/collections";
import { SUBJECTS } from "@/lib/subjects";
import { getTeacher } from "@/lib/teacher/context";
import { getTeacherClasses, getTeacherRequests, getTeacherSubjects } from "@/lib/teacher/data";
import { formatDate, formatTime } from "@/lib/time";

export const metadata: Metadata = { title: "Timetable – LiveLesson teacher" };

export default function TeacherTimetablePage({ searchParams }: PageProps<"/staff/timetable">) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Timetable searchParams={searchParams} />
    </Suspense>
  );
}

const shortLabel = (c: ClassDoc) => `${SUBJECTS[c.subject].name} (${c.exams.join(" + ")}): ${weekdayName(c.weekday)} ${formatClock(c.startMinute)}`;

async function Timetable({ searchParams }: Pick<PageProps<"/staff/timetable">, "searchParams">) {
  const { user, now } = await getTeacher();
  const params = await searchParams;
  const [classes, requests, subjects] = await Promise.all([
    getTeacherClasses(user.id),
    getTeacherRequests(user.id, now),
    getTeacherSubjects(user.id),
  ]);
  const pending = requests.filter((r) => r.status === "pending");
  const selected = typeof params.class === "string" && classes.some((c) => String(c._id) === params.class) ? params.class : undefined;
  // Monday to Saturday; Sunday only when something is on it.
  const usesSunday = classes.some((c) => c.weekday === 7) || pending.some((r) => weekdayOf(r.startsAt) === 7);
  const days = usesSunday ? WEEKDAYS : WEEKDAYS.slice(0, 6);

  return (
    <>
      <AdminHeader title="My timetable" intro="Your classes repeat every week. The admin sets the timetable; you add the class links." />
      <AdminBody>
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start">
          <Card className="flex min-w-0 flex-col gap-3">
            <h2 className="text-[16px]">Every week</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
              {days.map((d) => {
                const here = classes.filter((c) => c.weekday === d.value);
                const asked = pending.filter((r) => weekdayOf(r.startsAt) === d.value);
                return (
                  <section key={d.value} aria-label={d.long} className="flex min-h-[120px] flex-col gap-2 rounded-xl bg-canvas p-2.5">
                    <h3 className="px-1 text-[13px] font-semibold text-muted">{d.long}</h3>
                    {here.map((c) => (
                      <Link
                        key={String(c._id)}
                        href={`/staff/timetable?class=${c._id}#link`}
                        aria-current={selected === String(c._id) ? "true" : undefined}
                        className={`flex flex-col gap-1 rounded-lg border p-2.5 hover:border-brand aria-[current=true]:ring-2 aria-[current=true]:ring-brand ${
                          c.published === false ? "border-dashed border-line-strong bg-white" : "border-brand-border bg-brand-soft"
                        }`}
                      >
                        <b className="text-[13.5px] leading-snug">{classTitle(c)}</b>
                        <span className="text-[12px] text-muted">
                          {c.exams.join(" + ")} · {formatClock(c.startMinute)}
                        </span>
                        {c.published === false ? <StatusChip tone="stone">Not published yet</StatusChip> : <LinkStatus cls={c} />}
                      </Link>
                    ))}
                    {asked.map((r) => (
                      <div key={String(r._id)} className="flex flex-col gap-1 rounded-lg border border-dashed border-line-strong bg-white p-2.5">
                        <b className="text-[13.5px] leading-snug">
                          {SUBJECTS[r.subject].name} · {r.exam}
                        </b>
                        <span className="text-[12px] text-muted">{formatTime(r.startsAt)}</span>
                        <StatusChip tone="stone">Waiting for approval</StatusChip>
                      </div>
                    ))}
                    {!here.length && !asked.length && <p className="px-1 text-[12px] text-muted">No class</p>}
                  </section>
                );
              })}
            </div>
          </Card>

          <div className="flex flex-col gap-4">
            <Card className="flex scroll-mt-4 flex-col gap-3.5">
              <div id="link" className="scroll-mt-4">
                <h2 className="text-[17px]">Class link</h2>
                <p className="text-[13px] text-muted">
                  Create the class on your meeting app (Zoom, Google Meet, Liveboard…), then paste its link here. Students see a Join button 15 minutes before class.
                </p>
              </div>
              {classes.length ? (
                <>
                  <ClassLinkForm
                    key={selected ?? "first"}
                    selected={selected}
                    classes={classes.map((c) => ({ id: String(c._id), label: shortLabel(c), link: c.link }))}
                  />
                  <div className="border-t border-line pt-3">
                    <h3 className="text-[13px] font-semibold text-muted">Link status</h3>
                    <ul>
                      {classes.map((c) => (
                        <li key={String(c._id)} className="flex items-center gap-3 border-b border-line py-2.5 last:border-b-0">
                          <span className="min-w-0 flex-1 text-[13.5px] font-semibold">
                            {SUBJECTS[c.subject].name} · {WEEKDAYS[c.weekday - 1].short} {formatClock(c.startMinute)}
                          </span>
                          <LinkStatus cls={c} />
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              ) : (
                <p className="rounded-xl bg-canvas p-3 text-[13px] text-muted">You have no classes yet. Once the admin adds one, you can add its link here.</p>
              )}
            </Card>

            <Card className="flex flex-col gap-3.5">
              <div id="request" className="scroll-mt-4">
                <h2 className="text-[17px]">Ask for a class time</h2>
                <p className="text-[13px] text-muted">The admin approves it and adds it to the timetable.</p>
              </div>
              {subjects.length ? (
                <RequestClassForm subjects={subjects} />
              ) : (
                <p className="rounded-xl bg-canvas p-3 text-[13px] text-muted">Ask the admin to add your subjects first.</p>
              )}
              {requests.length > 0 && (
                <div className="border-t border-line pt-3">
                  <h3 className="text-[13px] font-semibold text-muted">Your requests</h3>
                  <ul>
                    {requests.map((r) => (
                      <li key={String(r._id)} className="flex items-center gap-3 border-b border-line py-2.5 last:border-b-0">
                        <div className="min-w-0 flex-1">
                          <b className="block text-[13.5px]">
                            {SUBJECTS[r.subject].name} · {r.exam}
                          </b>
                          <span className="text-[12px] text-muted">
                            Every {weekdayName(weekdayOf(r.startsAt))}, {formatTime(r.startsAt)} · asked {formatDate(r.createdAt)}
                          </span>
                        </div>
                        {r.status === "pending" ? (
                          <form action={cancelRequestAction}>
                            <input type="hidden" name="id" value={String(r._id)} />
                            <button type="submit" className="min-h-11 px-1 text-[13px] font-semibold text-muted underline hover:text-ink">
                              Cancel
                            </button>
                          </form>
                        ) : (
                          <StatusChip tone={r.status === "approved" ? "green" : "red"}>{r.status === "approved" ? "Approved" : "Declined"}</StatusChip>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          </div>
        </div>
      </AdminBody>
    </>
  );
}
