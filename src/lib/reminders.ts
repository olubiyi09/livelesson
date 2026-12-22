import "server-only";
import { ObjectId } from "mongodb";
import { classTitle } from "@/components/student/parts";
import { sessionsBetween } from "@/lib/classes";
import { collections, type ClassSession } from "@/lib/db/collections";
import { getDb } from "@/lib/db/mongo";
import { sendEmails, type Email } from "@/lib/email/send";
import { classReminderEmail } from "@/lib/email/templates";
import { siteOrigin } from "@/lib/request";
import { REMINDER_BEFORE_MS, formatTimeRange } from "@/lib/time";

/*
 * Class reminder emails, 30 minutes before class. Something must call
 * sendDueReminders() every few minutes: /api/cron/reminders does (see the
 * README for how to schedule it). Each student gets one email per meeting,
 * even if the job runs twice or two runs overlap.
 *
 * Who gets one: students with an active subscription who turned the class's
 * reminder on (or joined it before), and have not turned reminders off.
 */

export type ReminderRun = { meetings: number; emails: number; sent: number };

/** Sends reminders for meetings that start in the next 30 minutes. */
export async function sendDueReminders(now = new Date()): Promise<ReminderRun> {
  const { classes } = await collections();
  const published = await classes.find({ published: { $ne: false }, weekday: { $gte: 1 } }).toArray();
  // Due: the reminder time has passed but the class has not started. A run
  // that was missed still catches up, as long as the class is in the future.
  const due = sessionsBetween(published, now, 2).filter(
    (s) => s.startsAt > now && s.startsAt.getTime() - REMINDER_BEFORE_MS <= now.getTime(),
  );

  const run: ReminderRun = { meetings: due.length, emails: 0, sent: 0 };
  for (const session of due) {
    const emails = await remindersFor(session, now);
    run.emails += emails.length;
    if (emails.length) run.sent += await sendEmails(emails);
  }
  return run;
}

async function remindersFor(session: ClassSession, now: Date): Promise<Email[]> {
  const { profiles, subscriptions, reminderSends } = await collections();
  const classId = String(session._id);
  const wanted = await profiles
    .find({ remindersOn: classId, emailReminders: { $ne: false } }, { projection: { "profile.name": 1 } })
    .toArray();
  if (!wanted.length) return [];

  // Only students who can join: an active subscription right now.
  const paying = new Set(
    await subscriptions.distinct("userId", {
      userId: { $in: wanted.map((p) => p._id) },
      status: "paid",
      startsAt: { $lte: now },
      expiresAt: { $gt: now },
    }),
  );
  const students = wanted.filter((p) => paying.has(p._id) && ObjectId.isValid(p._id));
  if (!students.length) return [];

  // Claim each email before sending: a student whose claim already exists was
  // reminded by an earlier (or a parallel) run, so they are skipped.
  const key = (userId: string) => `${classId}:${session.startsAt.getTime()}:${userId}`;
  const claimed = new Set<string>();
  try {
    await reminderSends.insertMany(
      students.map((p) => ({ _id: key(p._id), sentAt: now })),
      { ordered: false },
    );
    students.forEach((p) => claimed.add(p._id));
  } catch (error) {
    // Duplicates (code 11000) are expected; the rest were inserted.
    const err = error as { code?: number; writeErrors?: { index: number; code: number }[]; insertedIds?: Record<number, string> };
    const dupes = err.writeErrors ?? [];
    if (!dupes.length || dupes.some((w) => w.code !== 11000)) throw error;
    const failed = new Set(dupes.map((w) => w.index));
    students.forEach((p, i) => !failed.has(i) && claimed.add(p._id));
  }
  if (!claimed.size) return [];

  const accounts = await getDb()
    .collection<{ _id: ObjectId; email: string; name?: string; role?: string }>("user")
    .find({ _id: { $in: [...claimed].map((id) => new ObjectId(id)) } }, { projection: { email: 1, name: 1, role: 1 } })
    .toArray();
  const names = new Map(students.map((p) => [p._id, p.profile?.name]));
  const origin = siteOrigin();
  return accounts
    .filter((a) => a.email && (!a.role || a.role === "student"))
    .map((a) => ({
      to: a.email,
      ...classReminderEmail({
        name: names.get(String(a._id)) || a.name,
        classTitle: classTitle(session),
        teacherName: session.teacherName,
        time: formatTimeRange(session.startsAt, session.endsAt),
        classUrl: `${origin}/classes/${classId}`,
        settingsUrl: `${origin}/account`,
      }),
    }));
}
