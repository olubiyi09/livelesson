import "server-only";
import { ObjectId } from "mongodb";
import { overlaps, sessionsSince, weeklyLabel } from "@/lib/classes";
import { collections, type ClassDoc, type ClassSession, type NoteDoc } from "@/lib/db/collections";
import { getDb } from "@/lib/db/mongo";
import { SUBJECTS, type SubjectId } from "@/lib/subjects";
import { DAY_MS, startOfDay } from "@/lib/time";

/*
 * Data for the teacher pages. Every query is limited to the teacher's own
 * user id (from the session, never from the form), so a teacher only ever
 * sees and changes their own classes, notes and requests.
 */

/** The teacher's weekly classes, drafts included, Monday first. */
export async function getTeacherClasses(teacherId: string): Promise<ClassDoc[]> {
  const { classes } = await collections();
  return classes.find({ teacherId, weekday: { $gte: 1 } }).sort({ weekday: 1, startMinute: 1 }).toArray();
}

/** One of the teacher's classes, or null if it is not theirs. */
export async function getTeacherClass(teacherId: string, id: string): Promise<ClassDoc | null> {
  if (!ObjectId.isValid(id)) return null;
  const { classes } = await collections();
  return classes.findOne({ _id: new ObjectId(id), teacherId, weekday: { $gte: 1 } });
}

/** Subjects the admin gave the teacher on the Teachers page. */
export async function getTeacherSubjects(teacherId: string): Promise<SubjectId[]> {
  const { staff } = await collections();
  return (await staff.findOne({ _id: teacherId }))?.subjects ?? [];
}

/** Pending requests, then ones decided in the last 30 days. */
export async function getTeacherRequests(teacherId: string, now: Date) {
  const { classRequests } = await collections();
  return classRequests
    .find({ teacherId, $or: [{ status: "pending" }, { createdAt: { $gte: new Date(now.getTime() - 30 * DAY_MS) } }] })
    .sort({ status: -1, createdAt: -1 })
    .limit(20)
    .toArray();
}

/** Notes the teacher uploaded, newest first. */
export async function getTeacherNotes(teacherId: string, limit = 60): Promise<NoteDoc[]> {
  const { notes } = await collections();
  return notes.find({ teacherId }).sort({ uploadedAt: -1 }).limit(limit).toArray();
}

/** Another of the teacher's weekly classes at an overlapping time, if any. */
export async function findTeacherClash(
  teacherId: string,
  slot: Pick<ClassDoc, "weekday" | "startMinute" | "durationMinutes">,
  except?: ObjectId,
) {
  const { classes } = await collections();
  const sameDay = await classes.find({ teacherId, weekday: slot.weekday, ...(except ? { _id: { $ne: except } } : {}) }).toArray();
  return sameDay.find((c) => overlaps(c, slot)) ?? null;
}

export function busyMessage(teacherName: string, other: ClassDoc) {
  return `${teacherName} already teaches ${SUBJECTS[other.subject].name} ${weeklyLabel(other).replace(/^Every/, "every")}.`;
}

/* ---------------- Notes per meeting ---------------- */

/** Whether notes were uploaded for this week's meeting of the class. */
export function notesFor(session: ClassSession, notes: NoteDoc[]) {
  const start = session.startsAt.getTime();
  const nextWeek = start + 7 * DAY_MS;
  return notes.filter((n) => {
    if (!n.classId || String(n.classId) !== String(session._id) || n.kind !== "note") return false;
    if (n.sessionStartsAt) return n.sessionStartsAt.getTime() === start;
    // Older notes without a meeting date: the week they were uploaded in.
    return n.uploadedAt.getTime() >= start && n.uploadedAt.getTime() < nextWeek;
  });
}

/**
 * Published meetings from the last `days` days, newest first, with their
 * notes. Weeks before a class was added to the timetable are left out.
 */
export function recentMeetings(classes: ClassDoc[], notes: NoteDoc[], now: Date, days = 14) {
  return sessionsSince(
    classes.filter((c) => c.published !== false),
    now,
    days,
  )
    .filter((session) => session.startsAt >= startOfDay(session.createdAt))
    .map((session) => ({ session, notes: notesFor(session, notes), ended: session.endsAt <= now }));
}

/* ---------------- Students ---------------- */

export type TeacherStudent = {
  id: string;
  name: string;
  email: string;
  /** The teacher's classes this student joined. */
  classIds: string[];
  joins: number;
  lastJoinedAt: Date;
};

/** How far back "My students" looks. */
export const STUDENT_WINDOW_DAYS = 90;

/**
 * Students who tapped Join for one of the teacher's classes in the last 90
 * days. Only name and email are shown: what the teacher needs to invite them
 * on the class platform.
 */
export async function getTeacherStudents(classIds: ObjectId[], now: Date): Promise<TeacherStudent[]> {
  if (!classIds.length) return [];
  const { joins, profiles } = await collections();
  const rows = await joins
    .aggregate<{ _id: string; classIds: ObjectId[]; joins: number; last: Date }>([
      { $match: { classId: { $in: classIds }, joinedAt: { $gte: new Date(now.getTime() - STUDENT_WINDOW_DAYS * DAY_MS) } } },
      { $group: { _id: "$userId", classIds: { $addToSet: "$classId" }, joins: { $sum: 1 }, last: { $max: "$joinedAt" } } },
      { $limit: 2000 },
    ])
    .toArray();
  const ids = rows.map((r) => r._id).filter((id) => ObjectId.isValid(id));
  if (!ids.length) return [];

  const [accounts, docs] = await Promise.all([
    getDb()
      .collection<{ _id: ObjectId; name: string; email: string; role?: string }>("user")
      .find({ _id: { $in: ids.map((id) => new ObjectId(id)) } }, { projection: { name: 1, email: 1, role: 1 } })
      .toArray(),
    profiles.find({ _id: { $in: ids } }, { projection: { "profile.name": 1 } }).toArray(),
  ]);
  const account = new Map(accounts.map((a) => [String(a._id), a]));
  const profileName = new Map(docs.map((d) => [d._id, d.profile?.name]));

  return rows
    .flatMap((r) => {
      const a = account.get(r._id);
      // Only students: a staff member testing the Join button is not listed.
      if (!a || (a.role && a.role !== "student")) return [];
      return [
        {
          id: r._id,
          name: profileName.get(r._id) || a.name || a.email,
          email: a.email,
          classIds: r.classIds.map(String),
          joins: r.joins,
          lastJoinedAt: r.last,
        },
      ];
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}
