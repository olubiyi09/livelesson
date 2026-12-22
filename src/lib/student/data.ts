import "server-only";
import { ObjectId } from "mongodb";
import { currentOrNextSession, sessionsBetween } from "@/lib/classes";
import { collections, type ClassSession, type NoteDoc, type SubscriptionDoc } from "@/lib/db/collections";
import type { ExamCode } from "@/lib/exams";
import type { SubjectId } from "@/lib/subjects";
import { DAY_MS, JOIN_OPENS_BEFORE_MS } from "@/lib/time";

/* ---------------- Subscriptions ---------------- */

/** The All-in-One subscription the student can use right now, if any. */
export async function getActiveSubscription(userId: string, now = new Date()): Promise<SubscriptionDoc | null> {
  const { subscriptions } = await collections();
  return subscriptions.findOne(
    { userId, status: "paid", startsAt: { $lte: now }, expiresAt: { $gt: now } },
    { sort: { expiresAt: -1 } },
  );
}

/** Paid subscriptions, newest first, for the payment history. */
export async function getPaymentHistory(userId: string): Promise<SubscriptionDoc[]> {
  const { subscriptions } = await collections();
  return subscriptions.find({ userId, status: "paid" }).sort({ paidAt: -1 }).limit(24).toArray();
}

export async function getReceipt(userId: string, reference: string): Promise<SubscriptionDoc | null> {
  const { subscriptions } = await collections();
  return subscriptions.findOne({ _id: reference, userId, status: "paid" });
}

/** One of the student's payments, whatever its status. */
export async function getPayment(userId: string, reference: string): Promise<SubscriptionDoc | null> {
  const { subscriptions } = await collections();
  return subscriptions.findOne({ _id: reference, userId });
}

/** How much of the paid period has passed, 0 to 100. */
export function termUsedPercent(sub: SubscriptionDoc, now = new Date()) {
  if (!sub.startsAt || !sub.expiresAt) return 0;
  const total = sub.expiresAt.getTime() - sub.startsAt.getTime();
  const used = now.getTime() - sub.startsAt.getTime();
  return Math.min(100, Math.max(0, Math.round((used / total) * 100)));
}

/* ---------------- Classes ---------------- */

/*
 * An active All-in-One subscription covers every published class, for every
 * exam and subject. Pages check getActiveSubscription first; these functions
 * only hide drafts.
 */
// Published weekly classes. `weekday` skips records from before classes were weekly.
const published = { published: { $ne: false }, weekday: { $gte: 1 } } as const;

/** Meetings from the start of today for `days` days, earliest first. Includes ones still running. */
export async function getTimetable({
  now = new Date(),
  days = 14,
  exam,
}: { now?: Date; days?: number; exam?: ExamCode } = {}): Promise<ClassSession[]> {
  const { classes } = await collections();
  const weekly = await classes.find({ ...published, ...(exam ? { exams: exam } : {}) }).toArray();
  return sessionsBetween(weekly, now, days);
}

/** Meetings that have not ended yet, earliest first. */
export async function getUpcomingClasses(now = new Date(), limit = 6): Promise<ClassSession[]> {
  const { classes } = await collections();
  const weekly = await classes.find(published).toArray();
  return sessionsBetween(weekly, now, 8)
    .filter((s) => s.endsAt > now)
    .slice(0, limit);
}

/** A weekly class's meeting today (if not over yet) or its next one. */
export async function getClass(id: string, now = new Date()): Promise<ClassSession | null> {
  if (!ObjectId.isValid(id)) return null;
  const { classes } = await collections();
  const cls = await classes.findOne({ _id: new ObjectId(id), ...published });
  return cls ? currentOrNextSession(cls, now) : null;
}

/**
 * Whether the Join button shows. It appears 15 minutes before class, once the
 * teacher has shared the link, and stays until the class ends.
 */
export type JoinState = "open" | "waiting_for_link" | "not_yet" | "ended";

export function joinState(cls: ClassSession, now = new Date()): JoinState {
  if (now >= cls.endsAt) return "ended";
  if (now.getTime() < cls.startsAt.getTime() - JOIN_OPENS_BEFORE_MS) return "not_yet";
  return cls.link ? "open" : "waiting_for_link";
}

/** Records a Join tap (attendance) for one week's meeting. */
export async function recordJoin(userId: string, session: ClassSession) {
  const { joins } = await collections();
  await joins.insertOne({ _id: new ObjectId(), userId, classId: session._id, sessionStartsAt: session.startsAt, joinedAt: new Date() });
  // Joining a class turns on its reminder, unless the student turned it off before.
  const { profiles } = await collections();
  const classId = String(session._id);
  await profiles.updateOne({ _id: userId, remindersOff: { $ne: classId } }, { $addToSet: { remindersOn: classId } });
}

/* ---------------- Notes ---------------- */

/** Class notes for every subject, newest first. */
export async function getNotes({ search, limit = 200 }: { search?: string; limit?: number } = {}) {
  const { notes } = await collections();
  const filter: Record<string, unknown> = {};
  if (search) {
    const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ title: pattern }, { fileName: pattern }];
  }
  return notes.find(filter).sort({ uploadedAt: -1 }).limit(limit).toArray();
}

export async function getNote(id: string): Promise<NoteDoc | null> {
  if (!ObjectId.isValid(id)) return null;
  const { notes } = await collections();
  return notes.findOne({ _id: new ObjectId(id) });
}

/** Extra materials from the same class as a note. */
export async function getMaterialsFor(note: NoteDoc): Promise<NoteDoc[]> {
  if (!note.classId) return [];
  const { notes } = await collections();
  return notes.find({ classId: note.classId, kind: "material" }).sort({ uploadedAt: 1 }).toArray();
}

export async function countNotesBySubject() {
  const { notes } = await collections();
  const rows = await notes
    .aggregate<{ _id: SubjectId; notes: number; materials: number }>([
      {
        $group: {
          _id: "$subject",
          notes: { $sum: { $cond: [{ $eq: ["$kind", "note"] }, 1, 0] } },
          materials: { $sum: { $cond: [{ $eq: ["$kind", "material"] }, 1, 0] } },
        },
      },
    ])
    .toArray();
  return Object.fromEntries(rows.map((r) => [r._id, { notes: r.notes, materials: r.materials }])) as Partial<
    Record<SubjectId, { notes: number; materials: number }>
  >;
}

/* ---------------- Reminders ---------------- */

/** Turns one class's reminder email on or off. False if the class does not exist. */
export async function setClassReminder(userId: string, classId: string, on: boolean) {
  if (!ObjectId.isValid(classId)) return false;
  const { profiles, classes } = await collections();
  if (!(await classes.countDocuments({ _id: new ObjectId(classId), ...published }, { limit: 1 }))) return false;
  await profiles.updateOne(
    { _id: userId },
    on
      ? { $addToSet: { remindersOn: classId }, $pull: { remindersOff: classId } }
      : { $pull: { remindersOn: classId }, $addToSet: { remindersOff: classId } },
  );
  return true;
}

export async function setEmailReminders(userId: string, on: boolean) {
  const { profiles } = await collections();
  await profiles.updateOne({ _id: userId }, { $set: { emailReminders: on, updatedAt: new Date() } });
}

export async function getReminderSettings(userId: string) {
  const { profiles } = await collections();
  const doc = await profiles.findOne({ _id: userId }, { projection: { emailReminders: 1, remindersOn: 1 } });
  return { emailReminders: doc?.emailReminders ?? true, remindersOn: new Set(doc?.remindersOn ?? []) };
}

/* ---------------- Announcements ---------------- */

/**
 * In-app announcements from the last 14 days for this student. Ones for
 * subscribers only (and older ones limited to an exam) need an active subscription.
 */
export async function getAnnouncementsFor(sub: SubscriptionDoc | null, now = new Date()) {
  const { announcements } = await collections();
  return announcements
    .find({
      status: "sent",
      inApp: true,
      audience: "students",
      sentAt: { $gte: new Date(now.getTime() - 14 * DAY_MS) },
      ...(sub ? {} : { subscribersOnly: { $ne: true }, exam: { $exists: false } }),
    })
    .sort({ sentAt: -1 })
    .limit(2)
    .toArray();
}
