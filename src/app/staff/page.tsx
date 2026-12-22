import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminBody, AdminHeader, Card, Skeleton, StatTile, StatusChip } from "@/components/admin/parts";
import { ExamChips, classTitle } from "@/components/student/parts";
import { LinkStatus } from "@/components/teacher/parts";
import { ButtonLink, buttonClasses } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Icon, icons } from "@/components/ui/Icon";
import { formatClock, sessionsBetween, weekdayName, weekdayOf } from "@/lib/classes";
import { SUBJECTS } from "@/lib/subjects";
import { getTeacher } from "@/lib/teacher/context";
import { STUDENT_WINDOW_DAYS, getTeacherClasses, getTeacherNotes, getTeacherRequests, getTeacherStudents, recentMeetings } from "@/lib/teacher/data";
import { formatTime, formatTimeRange, greeting, relativeDay, startsIn } from "@/lib/time";

export const metadata: Metadata = { title: "Dashboard – LiveLesson teacher" };

export default function TeacherDashboardPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const { user, now } = await getTeacher();
  const [classes, notes, requests] = await Promise.all([
    getTeacherClasses(user.id),
    getTeacherNotes(user.id),
    getTeacherRequests(user.id, now),
  ]);
  const live = classes.filter((c) => c.published !== false);
  const students = await getTeacherStudents(live.map((c) => c._id), now);
  const upcoming = sessionsBetween(live, now, 8)
    .filter((s) => s.endsAt > now)
    .slice(0, 5);
  const next = upcoming[0];
  const needLink = live.filter((c) => !c.link);
  const needNotes = recentMeetings(classes, notes, now, 7).filter((m) => m.ended && !m.notes.length);
  const pending = requests.filter((r) => r.status === "pending");

  return (
    <>
      <AdminHeader title={`${greeting(now)}, ${user.name}`}>
        <ButtonLink href="/staff/timetable" variant="secondary" size="sm">
          Class links
        </ButtonLink>
      </AdminHeader>
      <AdminBody>
        {next ? (
          <section className="flex flex-col gap-5 rounded-3xl bg-forest p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex min-w-0 flex-col gap-2">
              <Chip tone="yellow">
                {now >= next.startsAt
                  ? "Live now"
                  : `Next class · ${relativeDay(next.startsAt, now)}, starts in ${startsIn(next.startsAt, now)}`}
              </Chip>
              <h2 className="text-[24px] leading-tight sm:text-[26px]">{classTitle(next)}</h2>
              <p className="text-forest-text">
                {next.exams.join(" + ")} · {formatTimeRange(next.startsAt, next.endsAt)}
              </p>
            </div>
            {next.link ? (
              <a href={next.link} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "sun", size: "lg", className: "flex-none" })}>
                <Icon d={icons.video} className="size-5" />
                Open class link
              </a>
            ) : (
              <Link href={`/staff/timetable?class=${next._id}`} className={buttonClasses({ variant: "sun", size: "lg", className: "flex-none" })}>
                <Icon d={icons.plus} className="size-5" />
                Add class link
              </Link>
            )}
          </section>
        ) : (
          <Card className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <span aria-hidden="true" className="grid size-11 flex-none place-items-center rounded-xl bg-sky-soft text-sky-ink">
              <Icon d={icons.calendar} className="size-5" />
            </span>
            <div className="flex-1">
              <b className="text-[15px]">You have no classes on the timetable yet</b>
              <p className="text-[13px] text-muted">
                The admin adds your classes. You can also ask for a class time, and it shows here once the admin approves and publishes it.
              </p>
            </div>
            <ButtonLink href="/staff/timetable#request" variant="secondary" size="sm">
              Ask for a class time
            </ButtonLink>
          </Card>
        )}

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <StatTile label="Classes each week" value={live.length}>
            <span className="text-[12.5px] text-muted">On the timetable</span>
          </StatTile>
          <StatTile label="Students" value={students.length}>
            <span className="text-[12.5px] text-muted">Joined in the last {STUDENT_WINDOW_DAYS} days</span>
          </StatTile>
          <StatTile label="Need a class link" value={needLink.length}>
            <span className="text-[12.5px] text-muted">{needLink.length ? "Students cannot join these" : "All set"}</span>
          </StatTile>
          <StatTile label="Notes to upload" value={needNotes.length}>
            <span className="text-[12.5px] text-muted">From the last 7 days</span>
          </StatTile>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <Card className="flex min-w-0 flex-col">
            <h2 className="border-b border-line pb-3 text-[17px]">My classes</h2>
            {classes.length ? (
              <ul>
                {classes.map((c) => (
                  <li key={String(c._id)} className="flex flex-col gap-1.5 border-b border-line py-3 last:border-b-0 sm:flex-row sm:items-center sm:gap-3">
                    <div className="min-w-0 flex-1">
                      <b className="block text-[14px]">{classTitle(c)}</b>
                      <span className="text-[12.5px] text-muted">
                        Every {weekdayName(c.weekday)}, {formatClock(c.startMinute)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ExamChips exams={c.exams} />
                      {c.published === false ? <StatusChip tone="stone">Not published yet</StatusChip> : <LinkStatus cls={c} />}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="pt-3 text-[13px] text-muted">Your classes show here once the admin adds them.</p>
            )}
          </Card>

          <Card className="flex min-w-0 flex-col">
            <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
              <h2 className="text-[17px]">Coming up</h2>
              <Link href="/staff/timetable" className="text-[13px] font-semibold text-brand underline">
                Timetable
              </Link>
            </div>
            {upcoming.length || pending.length ? (
              <ul>
                {upcoming.map((s) => (
                  <li key={`${s._id}-${s.startsAt.getTime()}`} className="flex items-center gap-3 border-b border-line py-3 last:border-b-0">
                    <div className="min-w-0 flex-1">
                      <b className="block text-[14px]">
                        {SUBJECTS[s.subject].name} · {s.exams.join(" + ")}
                      </b>
                      <span className="text-[12.5px] text-muted">
                        {relativeDay(s.startsAt, now)} · {formatTime(s.startsAt)}
                      </span>
                    </div>
                    {s.startsAt.getTime() - now.getTime() < 60 * 60_000 && <StatusChip tone="yellow">{now >= s.startsAt ? "Live" : "Soon"}</StatusChip>}
                  </li>
                ))}
                {pending.map((r) => (
                  <li key={String(r._id)} className="flex items-center gap-3 border-b border-line py-3 last:border-b-0">
                    <div className="min-w-0 flex-1">
                      <b className="block text-[14px]">
                        {SUBJECTS[r.subject].name} · {r.exam}
                      </b>
                      <span className="text-[12.5px] text-muted">
                        Every {weekdayName(weekdayOf(r.startsAt))} · {formatTime(r.startsAt)}
                      </span>
                    </div>
                    <StatusChip tone="stone">Waiting for approval</StatusChip>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="pt-3 text-[13px] text-muted">Nothing in the next 7 days.</p>
            )}
          </Card>
        </div>

        {needNotes.length > 0 && (
          <Card className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <span aria-hidden="true" className="grid size-11 flex-none place-items-center rounded-xl bg-sky-soft text-sky-ink">
              <Icon d={icons.file} className="size-5" />
            </span>
            <div className="flex-1">
              <b className="text-[15px]">
                {needNotes.length === 1 ? "1 class is" : `${needNotes.length} classes are`} waiting for notes
              </b>
              <p className="text-[13px] text-muted">
                {needNotes
                  .slice(0, 3)
                  .map((m) => `${SUBJECTS[m.session.subject].name}, ${relativeDay(m.session.startsAt, now)}`)
                  .join("; ")}
                . Upload the PDF from your class so students can revise.
              </p>
            </div>
            <ButtonLink href="/staff/notes" variant="secondary" size="sm">
              Upload notes
            </ButtonLink>
          </Card>
        )}
      </AdminBody>
    </>
  );
}
