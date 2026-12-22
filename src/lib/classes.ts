/**
 * Weekly classes. A class is set up as "every Monday at 5:00 pm for 1 hour"
 * (ClassDoc) and repeats every week until the admin deletes or unpublishes it.
 * Students see each week's meeting as a session with real times (ClassSession),
 * worked out here in Nigerian time (WAT, UTC+1 all year, no daylight saving).
 *
 * No "server-only": these are plain functions, safe anywhere.
 */
import type { ClassDoc, ClassSession, Weekday } from "@/lib/db/collections";
import { DAY_MS, dayKey, startOfDay } from "@/lib/time";

const MINUTE_MS = 60_000;

export const WEEKDAYS: { value: Weekday; long: string; short: string }[] = [
  { value: 1, long: "Monday", short: "Mon" },
  { value: 2, long: "Tuesday", short: "Tue" },
  { value: 3, long: "Wednesday", short: "Wed" },
  { value: 4, long: "Thursday", short: "Thu" },
  { value: 5, long: "Friday", short: "Fri" },
  { value: 6, long: "Saturday", short: "Sat" },
  { value: 7, long: "Sunday", short: "Sun" },
];

export function isWeekday(value: unknown): value is Weekday {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 7;
}

export function weekdayName(day: Weekday) {
  return WEEKDAYS[day - 1].long;
}

/** The weekday in Nigeria: 1 = Monday … 7 = Sunday. */
export function weekdayOf(date: Date): Weekday {
  const sunday0 = new Date(`${dayKey(date)}T12:00:00Z`).getUTCDay();
  return (sunday0 === 0 ? 7 : sunday0) as Weekday;
}

/** Minutes after midnight in Nigeria, e.g. 5:30 pm → 1050. */
export function minuteOfDay(date: Date) {
  return Math.round((date.getTime() - startOfDay(date).getTime()) / MINUTE_MS);
}

/** "17:00" → 1020 (minutes after midnight). Null if not a valid time. */
export function parseClock(text: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec(text);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h < 24 && min < 60 ? h * 60 + min : null;
}

/** 1020 → "17:00", for form values. */
export function clockValue(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** 1020 → "5:00 pm" */
export function formatClock(minutes: number) {
  const h = Math.floor(minutes / 60) % 24;
  return `${h % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

/** "Every Monday, 5:00 pm to 6:00 pm" */
export function weeklyLabel(cls: Pick<ClassDoc, "weekday" | "startMinute" | "durationMinutes">) {
  return `Every ${weekdayName(cls.weekday)}, ${formatClock(cls.startMinute)} to ${formatClock(cls.startMinute + cls.durationMinutes)}`;
}

/** Whether two weekly classes meet at overlapping times on the same day. */
export function overlaps(
  a: Pick<ClassDoc, "weekday" | "startMinute" | "durationMinutes">,
  b: Pick<ClassDoc, "weekday" | "startMinute" | "durationMinutes">,
) {
  return (
    a.weekday === b.weekday &&
    a.startMinute < b.startMinute + b.durationMinutes &&
    b.startMinute < a.startMinute + a.durationMinutes
  );
}

/** The meeting of `cls` on the Nigerian day that starts at `dayStart`. */
function sessionOn(cls: ClassDoc, dayStart: Date): ClassSession {
  const startsAt = new Date(dayStart.getTime() + cls.startMinute * MINUTE_MS);
  return { ...cls, startsAt, endsAt: new Date(startsAt.getTime() + cls.durationMinutes * MINUTE_MS) };
}

/** Every meeting from the start of today for `days` days, earliest first. */
export function sessionsBetween(classes: ClassDoc[], now: Date, days: number): ClassSession[] {
  const today = startOfDay(now);
  const out: ClassSession[] = [];
  for (let i = 0; i < days; i++) {
    const dayStart = new Date(today.getTime() + i * DAY_MS);
    const weekday = weekdayOf(new Date(dayStart.getTime() + 12 * 3_600_000));
    for (const cls of classes) if (cls.weekday === weekday) out.push(sessionOn(cls, dayStart));
  }
  return out.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}

/** This week's meeting if it has not ended yet, otherwise next week's. */
export function currentOrNextSession(cls: ClassDoc, now: Date): ClassSession {
  for (const session of sessionsBetween([cls], now, 8)) if (session.endsAt > now) return session;
  // Unreachable for a valid weekday; keeps the type honest.
  return sessionOn(cls, startOfDay(new Date(now.getTime() + 7 * DAY_MS)));
}

/** A key for one meeting, e.g. for React lists: "<class id>-<date>". */
export function sessionKey(session: ClassSession) {
  return `${String(session._id)}-${dayKey(session.startsAt)}`;
}

/** Class lengths the forms offer, in minutes. */
export const CLASS_DURATIONS = [30, 45, 60, 90, 120];

/**
 * Reads and checks the "Every", "Time" and "Length" fields of a class form
 * (weekday, time as "17:00", duration in minutes).
 */
export function readSchedule(fd: FormData) {
  const field = (key: string) => String(fd.get(key) ?? "").trim();
  const weekday = Number(field("weekday"));
  const startMinute = parseClock(field("time"));
  const durationMinutes = Number(field("duration") || 60);
  const fieldErrors: Record<string, string> = {};
  if (!isWeekday(weekday)) fieldErrors.weekday = "Choose a day.";
  if (startMinute === null) fieldErrors.time = "Choose a time.";
  if (!CLASS_DURATIONS.includes(durationMinutes)) fieldErrors.duration = "Choose how long the class is.";
  if (startMinute !== null && startMinute + durationMinutes > 24 * 60) fieldErrors.duration = "The class must end before midnight.";
  return { weekday: weekday as Weekday, startMinute: startMinute ?? 0, durationMinutes, fieldErrors };
}

/** Meetings that have started in the last `days` days (and today's that started already), newest first. */
export function sessionsSince(classes: ClassDoc[], now: Date, days: number): ClassSession[] {
  return sessionsBetween(classes, new Date(now.getTime() - days * DAY_MS), days + 1)
    .filter((s) => s.startsAt <= now)
    .reverse();
}
