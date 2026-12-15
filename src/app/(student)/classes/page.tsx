import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormSkeleton } from "@/components/auth/AuthParts";
import { JoinButton } from "@/components/student/JoinButton";
import { NoPackageNotice } from "@/components/student/NoPackageNotice";
import { ExamChips, classTitle } from "@/components/student/parts";
import { ReminderToggle } from "@/components/student/ReminderToggle";
import { PageBody, PageHeader } from "@/components/student/StudentHeader";
import { Chip } from "@/components/ui/Chip";
import type { ClassDoc, SubscriptionDoc } from "@/lib/db/collections";
import { getStudent } from "@/lib/student/context";
import { getReminderSettings, getTimetable, joinState } from "@/lib/student/data";
import { SUBJECTS, isSubjectId, type SubjectId } from "@/lib/subjects";
import { DAY_MS, REMINDER_BEFORE_MS, TIME_ZONE, dayKey, formatLongDay, formatTime, formatTimeRange, startsIn } from "@/lib/time";

export const metadata: Metadata = { title: "Classes – LessonLive" };

type View = "list" | "calendar";

export default function ClassesPage({ searchParams }: PageProps<"/classes">) {
  return (
    <Suspense fallback={<div className="p-6"><FormSkeleton rows={4} /></div>}>
      <Classes searchParams={searchParams} />
    </Suspense>
  );
}

async function Classes({ searchParams }: Pick<PageProps<"/classes">, "searchParams">) {
  const { subscription, now, user } = await getStudent();
  const params = await searchParams;
  const subject = typeof params.subject === "string" && isSubjectId(params.subject) ? params.subject : undefined;
  const view: View = params.view === "calendar" ? "calendar" : "list";

  if (!subscription) {
    return (
      <>
        <PageHeader>
          <h1 className="text-[22px]">Classes</h1>
        </PageHeader>
        <PageBody narrow>
          <NoPackageNotice what="your timetable" />
        </PageBody>
      </>
    );
  }

  const [classes, reminders] = await Promise.all([
    getTimetable(subscription, { now, days: view === "calendar" ? 7 : 14, subject }),
    getReminderSettings(user.id),
  ]);
  const days = groupByDay(classes);
  const hrefFor = (next: { subject?: SubjectId | null; view?: View }) => {
    const q = new URLSearchParams();
    const s = next.subject === undefined ? subject : next.subject;
    const v = next.view ?? view;
    if (s) q.set("subject", s);
    if (v === "calendar") q.set("view", v);
    const str = q.toString();
    return str ? `/classes?${str}` : "/classes";
  };

  return (
    <>
      <PageHeader>
        <h1 className="text-[22px]">Classes</h1>
        <div className="flex w-full flex-col gap-3 lg:w-auto lg:flex-row lg:items-center">
          <nav aria-label="Filter by subject" className="-mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">
            <FilterChip href={hrefFor({ subject: null })} active={!subject}>
              All subjects
            </FilterChip>
            {subscription.subjects.map((s) => (
              <FilterChip key={s} href={hrefFor({ subject: s })} active={subject === s}>
                {SUBJECTS[s].short}
              </FilterChip>
            ))}
          </nav>
          <div role="group" aria-label="View" className="grid grid-cols-2 rounded-xl bg-stone-soft p-1 lg:w-[200px]">
            <ViewTab href={hrefFor({ view: "list" })} active={view === "list"}>
              List
            </ViewTab>
            <ViewTab href={hrefFor({ view: "calendar" })} active={view === "calendar"}>
              Calendar
            </ViewTab>
          </div>
        </div>
      </PageHeader>
      <PageBody>
        {view === "list" && <WeekStrip now={now} days={days} />}
        {classes.length === 0 ? (
          <p className="rounded-2xl border border-line bg-white p-4 text-muted">
            {subject
              ? `No ${SUBJECTS[subject].name} classes in the next two weeks.`
              : "No classes in the next two weeks yet. Your teachers are setting up the timetable."}
          </p>
        ) : view === "list" ? (
          days.map(({ key, date, classes: dayClasses }) => (
            <section key={key} id={`day-${key}`} aria-labelledby={`h-${key}`} className="flex scroll-mt-4 flex-col gap-3">
              <h2 id={`h-${key}`} className="pt-1 text-xs font-semibold tracking-[0.08em] text-muted uppercase">
                {dayLabel(date, now)}
              </h2>
              {dayClasses.map((cls) => (
                <ClassRow
                  key={String(cls._id)}
                  cls={cls}
                  now={now}
                  sub={subscription}
                  reminderOn={reminders.emailReminders && !reminders.remindersOff.has(String(cls._id))}
                  remindersEnabled={reminders.emailReminders}
                />
              ))}
            </section>
          ))
        ) : (
          <CalendarWeek now={now} days={days} />
        )}
        {!reminders.emailReminders && (
          <p className="text-[13px] text-muted">
            Class reminders by email are off.{" "}
            <Link href="/account" className="font-semibold text-brand underline">
              Turn them on in Account
            </Link>
          </p>
        )}
      </PageBody>
    </>
  );
}

function FilterChip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex min-h-10 flex-none items-center rounded-full border-[1.5px] px-3.5 text-[13.5px] font-semibold ${
        active ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink hover:border-ink"
      }`}
    >
      {children}
    </Link>
  );
}

function ViewTab({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`grid min-h-10 place-items-center rounded-lg text-[13.5px] font-semibold ${active ? "bg-white text-ink shadow-sm" : "text-muted"}`}
    >
      {children}
    </Link>
  );
}

type Day = { key: string; date: Date; classes: ClassDoc[] };

function groupByDay(classes: ClassDoc[]): Day[] {
  const days = new Map<string, Day>();
  for (const cls of classes) {
    const key = dayKey(cls.startsAt);
    if (!days.has(key)) days.set(key, { key, date: cls.startsAt, classes: [] });
    days.get(key)!.classes.push(cls);
  }
  return [...days.values()];
}

function dayLabel(date: Date, now: Date) {
  const key = dayKey(date);
  if (key === dayKey(now)) return `Today · ${formatLongDay(date)}`;
  if (key === dayKey(new Date(now.getTime() + DAY_MS))) return `Tomorrow · ${formatLongDay(date)}`;
  return formatLongDay(date);
}

const weekday = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, weekday: "short" });
const dayOfMonth = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, day: "numeric" });

/** Phones: the next 7 days; days with classes link to their group. */
function WeekStrip({ now, days }: { now: Date; days: Day[] }) {
  const withClasses = new Set(days.map((d) => d.key));
  const todayKey = dayKey(now);
  return (
    <nav aria-label="This week" className="grid grid-cols-7 gap-1 lg:hidden">
      {Array.from({ length: 7 }, (_, i) => {
        const date = new Date(now.getTime() + i * DAY_MS);
        const key = dayKey(date);
        const has = withClasses.has(key);
        const isToday = key === todayKey;
        const body = (
          <>
            <span className="text-[11px]">{weekday.format(date)}</span>
            <b className="text-[15px]">{dayOfMonth.format(date)}</b>
            <span aria-hidden="true" className={`size-1 rounded-full ${has ? (isToday ? "bg-sun" : "bg-brand") : "bg-transparent"}`} />
          </>
        );
        const cls = `flex flex-col items-center gap-0.5 rounded-xl py-2 ${isToday ? "bg-ink text-white" : "bg-white text-ink"}`;
        return has ? (
          <a key={key} href={`#day-${key}`} className={cls} aria-label={formatLongDay(date)}>
            {body}
          </a>
        ) : (
          <span key={key} className={`${cls} opacity-60`} aria-label={`${formatLongDay(date)}, no classes`}>
            {body}
          </span>
        );
      })}
    </nav>
  );
}

function ClassRow({
  cls,
  now,
  sub,
  reminderOn,
  remindersEnabled,
}: {
  cls: ClassDoc;
  now: Date;
  sub: SubscriptionDoc;
  reminderOn: boolean;
  remindersEnabled: boolean;
}) {
  const state = joinState(cls, now);
  const live = state === "open" || state === "waiting_for_link";
  const reminderAt = new Date(cls.startsAt.getTime() - REMINDER_BEFORE_MS);
  const showReminder = remindersEnabled && reminderAt > now;
  const exams = cls.exams.filter((e) => sub.exams.includes(e));

  return (
    <article
      className={`flex flex-col gap-3 rounded-2xl border bg-white p-4 lg:flex-row lg:items-center lg:gap-4 ${
        live ? "border-2 border-brand" : "border-line"
      } ${state === "ended" ? "opacity-60" : ""}`}
    >
      <div className="flex items-center justify-between gap-3 lg:contents">
        <div className="font-display text-[17px] font-semibold whitespace-nowrap lg:w-[190px] lg:text-[18px]">
          {formatTimeRange(cls.startsAt, cls.endsAt)}
        </div>
        <div className="flex gap-1.5 lg:order-3">
          {live && now < cls.startsAt && <Chip tone="yellow">Starts in {startsIn(cls.startsAt, now)}</Chip>}
          {live && now >= cls.startsAt && <Chip tone="yellow">Live now</Chip>}
          {state === "ended" && <Chip tone="stone">Ended</Chip>}
          <ExamChips exams={exams} />
        </div>
      </div>
      <div className="min-w-0 lg:flex-1">
        <h3 className="text-[15px] font-semibold">
          <Link href={`/classes/${cls._id}`} className="hover:underline">
            {classTitle(cls)}
          </Link>
        </h3>
        <p className="text-[13px] text-muted">{cls.teacherName}</p>
      </div>
      {(showReminder || live) && (
        <div className="flex flex-wrap items-center justify-between gap-2 lg:order-4 lg:flex-nowrap">
          {showReminder && <ReminderToggle classId={String(cls._id)} on={reminderOn} at={formatTime(reminderAt)} />}
          {live && <JoinButton cls={cls} state={state} dark={false} />}
        </div>
      )}
    </article>
  );
}

/** Seven columns, one per day from today. */
function CalendarWeek({ now, days }: { now: Date; days: Day[] }) {
  const byKey = new Map(days.map((d) => [d.key, d]));
  return (
    <div className="grid gap-3 md:grid-cols-7 md:gap-2">
      {Array.from({ length: 7 }, (_, i) => {
        const date = new Date(now.getTime() + i * DAY_MS);
        const key = dayKey(date);
        const day = byKey.get(key);
        return (
          <section key={key} aria-label={formatLongDay(date)} className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-2.5 md:min-h-[280px]">
            <h2 className={`rounded-lg px-2 py-1.5 text-[13px] font-semibold ${i === 0 ? "bg-ink text-white" : "bg-canvas"}`}>
              {weekday.format(date)} {dayOfMonth.format(date)}
            </h2>
            {day?.classes.map((cls) => (
              <Link
                key={String(cls._id)}
                href={`/classes/${cls._id}`}
                className={`flex flex-col gap-0.5 rounded-lg border-l-4 bg-brand-soft p-2 text-[12.5px] hover:bg-brand-border ${
                  joinState(cls, now) === "ended" ? "border-line-strong opacity-60" : "border-brand"
                }`}
              >
                <b>{formatTime(cls.startsAt)}</b>
                <span className="font-semibold">{SUBJECTS[cls.subject].short}</span>
                <span className="text-muted">{cls.topic}</span>
              </Link>
            )) ?? <p className="px-2 text-[12px] text-muted">No classes</p>}
          </section>
        );
      })}
    </div>
  );
}
