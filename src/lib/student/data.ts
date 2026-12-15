import "server-only";
import { ObjectId } from "mongodb";
import { collections, type ClassDoc, type NoteDoc, type PackageDoc, type SubscriptionDoc } from "@/lib/db/collections";
import type { SubjectId } from "@/lib/subjects";
import { DAY_MS, JOIN_OPENS_BEFORE_MS, startOfDay } from "@/lib/time";

/* ---------------- Packages and subscriptions ---------------- */

export async function listPackages(): Promise<PackageDoc[]> {
  const { packages } = await collections();
  return packages.find({ active: true }).sort({ sort: 1, name: 1 }).toArray();
}

export async function getPackage(id: string): Promise<PackageDoc | null> {
  const { packages } = await collections();
  return packages.findOne({ _id: id, active: true });
}

/** The package the student can use right now, if any. */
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

/** Classes a subscription covers: its subjects, for one of its exams. */
function classFilter(sub: Pick<SubscriptionDoc, "subjects" | "exams">) {
  return { subject: { $in: sub.subjects }, exams: { $in: sub.exams }, published: { $ne: false } };
}

/** Classes from the start of today for `days` days, earliest first. Includes classes still running. */
export async function getTimetable(
  sub: Pick<SubscriptionDoc, "subjects" | "exams">,
  { now = new Date(), days = 14, subject }: { now?: Date; days?: number; subject?: SubjectId } = {},
): Promise<ClassDoc[]> {
  const { classes } = await collections();
  const from = startOfDay(now);
  const to = new Date(from.getTime() + days * DAY_MS);
  const filter = classFilter(sub);
  if (subject) filter.subject = { $in: sub.subjects.includes(subject) ? [subject] : [] };
  return classes.find({ ...filter, startsAt: { $gte: from, $lt: to } }).sort({ startsAt: 1 }).toArray();
}

/** Classes that have not ended yet, earliest first. */
export async function getUpcomingClasses(
  sub: Pick<SubscriptionDoc, "subjects" | "exams">,
  now = new Date(),
  limit = 6,
): Promise<ClassDoc[]> {
  const { classes } = await collections();
  return classes
    .find({ ...classFilter(sub), endsAt: { $gt: now } })
    .sort({ startsAt: 1 })
    .limit(limit)
    .toArray();
}

export async function getClass(id: string): Promise<ClassDoc | null> {
  if (!ObjectId.isValid(id)) return null;
  const { classes } = await collections();
  return classes.findOne({ _id: new ObjectId(id), published: { $ne: false } });
}

export function coversClass(sub: Pick<SubscriptionDoc, "subjects" | "exams">, cls: ClassDoc) {
  return sub.subjects.includes(cls.subject) && cls.exams.some((e) => sub.exams.includes(e));
}

/**
 * Whether the Join button shows. It appears 15 minutes before class, once the
 * teacher has shared the link, and stays until the class ends.
 */
export type JoinState = "open" | "waiting_for_link" | "not_yet" | "ended";

export function joinState(cls: ClassDoc, now = new Date()): JoinState {
  if (now >= cls.endsAt) return "ended";
  if (now.getTime() < cls.startsAt.getTime() - JOIN_OPENS_BEFORE_MS) return "not_yet";
  return cls.link ? "open" : "waiting_for_link";
}

/** Records a Join tap (attendance). */
export async function recordJoin(userId: string, classId: ObjectId) {
  const { joins } = await collections();
  await joins.insertOne({ _id: new ObjectId(), userId, classId, joinedAt: new Date() });
}

/* ---------------- Notes ---------------- */

export async function getNotes(subjects: SubjectId[], { search, limit = 200 }: { search?: string; limit?: number } = {}) {
  const { notes } = await collections();
  const filter: Record<string, unknown> = { subject: { $in: subjects } };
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

export async function countNotesBySubject(subjects: SubjectId[]) {
  const { notes } = await collections();
  const rows = await notes
    .aggregate<{ _id: SubjectId; notes: number; materials: number }>([
      { $match: { subject: { $in: subjects } } },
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

export async function setClassReminder(userId: string, classId: string, on: boolean) {
  const { profiles } = await collections();
  await profiles.updateOne(
    { _id: userId },
    on ? { $pull: { remindersOff: classId } } : { $addToSet: { remindersOff: classId } },
  );
}

export async function setEmailReminders(userId: string, on: boolean) {
  const { profiles } = await collections();
  await profiles.updateOne({ _id: userId }, { $set: { emailReminders: on, updatedAt: new Date() } });
}

export async function getReminderSettings(userId: string) {
  const { profiles } = await collections();
  const doc = await profiles.findOne({ _id: userId }, { projection: { emailReminders: 1, remindersOff: 1 } });
  return { emailReminders: doc?.emailReminders ?? true, remindersOff: new Set(doc?.remindersOff ?? []) };
}

/* ---------------- Announcements ---------------- */

/** In-app announcements from the last 14 days for this student. */
export async function getAnnouncementsFor(sub: Pick<SubscriptionDoc, "exams"> | null, now = new Date()) {
  const { announcements } = await collections();
  return announcements
    .find({
      status: "sent",
      inApp: true,
      audience: "students",
      sentAt: { $gte: new Date(now.getTime() - 14 * DAY_MS) },
      $or: [{ exam: { $exists: false } }, ...(sub ? [{ exam: { $in: sub.exams } }] : [])],
    })
    .sort({ sentAt: -1 })
    .limit(2)
    .toArray();
}
