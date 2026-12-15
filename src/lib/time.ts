/**
 * Dates and times as Nigerian students see them (West Africa Time), whatever
 * time zone the server runs in.
 */
export const TIME_ZONE = "Africa/Lagos";
const MINUTE = 60_000;
export const DAY_MS = 24 * 60 * MINUTE;

const timeFormat = new Intl.DateTimeFormat("en-NG", {
  timeZone: TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/** "6:00 pm" */
export function formatTime(date: Date) {
  return timeFormat.format(date).replace(/\s?([ap])\.?m\.?/i, (_, p: string) => ` ${p.toLowerCase()}m`);
}

/** "6:00 pm to 7:00 pm" */
export function formatTimeRange(start: Date, end: Date) {
  return `${formatTime(start)} to ${formatTime(end)}`;
}

/** "2026-12-07": the calendar day in Nigeria, for grouping and comparing days. */
export function dayKey(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);
}

/** "Monday 7 December" */
export function formatLongDay(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
}

/** "Thu 12 Nov" */
export function formatShortDate(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date);
}

/** "3 Dec 2026" */
export function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

/** "Today", "Tomorrow", or "Thu 12 Nov". */
export function relativeDay(date: Date, now: Date) {
  const key = dayKey(date);
  if (key === dayKey(now)) return "Today";
  if (key === dayKey(new Date(now.getTime() + DAY_MS))) return "Tomorrow";
  return formatShortDate(date);
}

/** "Good morning", "Good afternoon" or "Good evening", by the hour in Nigeria. */
export function greeting(now: Date) {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "numeric", hourCycle: "h23" }).format(now),
  );
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** Midnight at the start of the Nigerian day that contains `date`. WAT is UTC+1 all year. */
export function startOfDay(date: Date) {
  return new Date(`${dayKey(date)}T00:00:00+01:00`);
}

/** "in 12 min", "in 2 hr 5 min" */
export function startsIn(start: Date, now: Date) {
  const minutes = Math.max(0, Math.round((start.getTime() - now.getTime()) / MINUTE));
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

export const JOIN_OPENS_BEFORE_MS = 15 * MINUTE;
export const REMINDER_BEFORE_MS = 30 * MINUTE;
