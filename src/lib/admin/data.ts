import "server-only";
import { ObjectId } from "mongodb";
import { collections, type ClassDoc, type ExamSubjectsDoc, type SubscriptionDoc } from "@/lib/db/collections";
import { getDb } from "@/lib/db/mongo";
import { EXAMS, type ExamCode } from "@/lib/exams";
import type { SubjectId } from "@/lib/subjects";
import { DAY_MS } from "@/lib/time";

/* ---------------- People ---------------- */

/** Better Auth's `user` record, as stored. */
export type UserRecord = {
  _id: ObjectId;
  name: string;
  email: string;
  role?: string;
  mustChangePassword?: boolean;
  createdAt: Date;
};

function users() {
  return getDb().collection<UserRecord>("user");
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export type TeacherRow = {
  id: string;
  name: string;
  email: string;
  subjects: SubjectId[];
  /** Has not logged in and set their own password yet. */
  invited: boolean;
  lastInviteAt?: Date;
};

export async function listTeachers(): Promise<TeacherRow[]> {
  const { staff } = await collections();
  const rows = await users().find({ role: "teacher" }).sort({ name: 1 }).toArray();
  const extra = new Map((await staff.find({ _id: { $in: rows.map((u) => String(u._id)) } }).toArray()).map((s) => [s._id, s]));
  return rows.map((u) => ({
    id: String(u._id),
    name: u.name,
    email: u.email,
    subjects: extra.get(String(u._id))?.subjects ?? [],
    invited: Boolean(u.mustChangePassword),
    lastInviteAt: extra.get(String(u._id))?.lastInviteAt,
  }));
}

export async function getUserRecord(id: string) {
  if (!ObjectId.isValid(id)) return null;
  return users().findOne({ _id: new ObjectId(id) });
}

export type StudentStatus = "active" | "pending" | "expired" | "signed_up";

export type StudentRow = {
  id: string;
  name: string;
  email: string;
  packageName?: string;
  status: StudentStatus;
  accessUntil?: Date;
  joinedAt: Date;
};

/** Students, newest first, with their package status. */
export async function listStudents({ search, now, limit = 100 }: { search?: string; now: Date; limit?: number }) {
  const { profiles, subscriptions } = await collections();
  const filter: Record<string, unknown> = { role: { $nin: ["teacher", "admin"] } };
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    // Names typed at sign-up live on the profile, not the user record.
    const byProfile = await profiles.find({ "profile.name": pattern }, { projection: { _id: 1 } }).limit(200).toArray();
    filter.$or = [
      { email: pattern },
      { name: pattern },
      { _id: { $in: byProfile.filter((p) => ObjectId.isValid(p._id)).map((p) => new ObjectId(p._id)) } },
    ];
  }
  const [rows, total] = await Promise.all([
    users().find(filter).sort({ createdAt: -1 }).limit(limit).toArray(),
    users().countDocuments(filter),
  ]);
  const ids = rows.map((u) => String(u._id));
  const [profileDocs, subs] = await Promise.all([
    profiles.find({ _id: { $in: ids } }, { projection: { "profile.name": 1 } }).toArray(),
    subscriptions.find({ userId: { $in: ids }, status: { $in: ["paid", "pending"] } }).sort({ createdAt: -1 }).toArray(),
  ]);
  const names = new Map(profileDocs.map((p) => [p._id, p.profile?.name]));
  const subsByUser = new Map<string, SubscriptionDoc[]>();
  for (const s of subs) subsByUser.set(s.userId, [...(subsByUser.get(s.userId) ?? []), s]);

  const students: StudentRow[] = rows.map((u) => {
    const id = String(u._id);
    const mine = subsByUser.get(id) ?? [];
    const paid = mine.filter((s) => s.status === "paid").sort((a, b) => b.expiresAt!.getTime() - a.expiresAt!.getTime());
    const latestPaid = paid[0];
    const pending = mine.find((s) => s.status === "pending");
    let status: StudentStatus = "signed_up";
    let pkg: SubscriptionDoc | undefined;
    if (latestPaid && latestPaid.expiresAt! > now) [status, pkg] = ["active", latestPaid];
    else if (pending) [status, pkg] = ["pending", pending];
    else if (latestPaid) [status, pkg] = ["expired", latestPaid];
    return {
      id,
      name: names.get(id) || u.name || "(no name yet)",
      email: u.email,
      packageName: pkg?.packageName,
      status,
      accessUntil: status === "pending" ? undefined : pkg?.expiresAt,
      joinedAt: u.createdAt,
    };
  });
  return { students, total };
}

/* ---------------- Subjects ---------------- */

export const DEFAULT_EXAM_SUBJECTS: Record<ExamCode, { subjects: SubjectId[]; required: SubjectId[] }> = {
  JAMB: {
    subjects: ["english", "maths", "physics", "chemistry", "biology", "economics", "government", "literature", "geography"],
    required: ["english"],
  },
  WAEC: {
    subjects: ["english", "maths", "civic", "physics", "chemistry", "biology", "economics", "government", "literature", "geography", "further_maths", "agric"],
    required: ["english", "maths", "civic"],
  },
  NECO: {
    subjects: ["english", "maths", "civic", "physics", "chemistry", "biology", "economics", "government", "literature", "geography", "further_maths", "agric"],
    required: ["english", "maths", "civic"],
  },
  GCE: {
    subjects: ["english", "maths", "physics", "chemistry", "biology", "economics", "government", "literature", "geography", "agric"],
    required: ["english", "maths"],
  },
};

export type ExamSubjects = Record<ExamCode, { subjects: SubjectId[]; required: SubjectId[] }>;

/** Each exam's subjects: what the admin saved, or the defaults. */
export async function getExamSubjects(): Promise<ExamSubjects> {
  const { examSubjects } = await collections();
  const saved = new Map((await examSubjects.find().toArray()).map((d: ExamSubjectsDoc) => [d._id, d]));
  return Object.fromEntries(
    EXAMS.map((exam) => {
      const doc = saved.get(exam);
      return [exam, doc ? { subjects: doc.subjects, required: doc.required } : DEFAULT_EXAM_SUBJECTS[exam]];
    }),
  ) as ExamSubjects;
}

/* ---------------- Packages ---------------- */

export async function listAllPackages() {
  const { packages } = await collections();
  return packages.find().sort({ active: -1, sort: 1, createdAt: 1 }).toArray();
}

/** Students with an active paid subscription, per package. */
export async function subscriberCounts(now: Date) {
  const { subscriptions } = await collections();
  const rows = await subscriptions
    .aggregate<{ _id: string; n: number }>([
      { $match: { status: "paid", startsAt: { $lte: now }, expiresAt: { $gt: now } } },
      { $group: { _id: "$packageId", users: { $addToSet: "$userId" } } },
      { $project: { n: { $size: "$users" } } },
    ])
    .toArray();
  return new Map(rows.map((r) => [r._id, r.n]));
}

/* ---------------- Payments ---------------- */

export type PaymentTab = "payments" | "active" | "expired";
export type PaymentStatus = "paid" | "pending" | "failed" | "expired";

export type PaymentRow = SubscriptionDoc & { studentName: string; studentEmail: string; displayStatus: PaymentStatus };

async function withStudents(subs: SubscriptionDoc[], now: Date): Promise<PaymentRow[]> {
  const { profiles } = await collections();
  const ids = [...new Set(subs.map((s) => s.userId))];
  const [profileDocs, userDocs] = await Promise.all([
    profiles.find({ _id: { $in: ids } }, { projection: { "profile.name": 1 } }).toArray(),
    users()
      .find({ _id: { $in: ids.filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id)) } }, { projection: { name: 1, email: 1 } })
      .toArray(),
  ]);
  const names = new Map(profileDocs.map((p) => [p._id, p.profile?.name]));
  const userById = new Map(userDocs.map((u) => [String(u._id), u]));
  return subs.map((s) => ({
    ...s,
    studentName: names.get(s.userId) || userById.get(s.userId)?.name || "(deleted user)",
    studentEmail: userById.get(s.userId)?.email ?? "",
    displayStatus: s.status === "paid" && s.expiresAt! <= now ? "expired" : s.status,
  }));
}

/** Rows for the Payments page tabs. Search matches the student or the reference. */
export async function listPayments({ tab, search, now, limit = 200 }: { tab: PaymentTab; search?: string; now: Date; limit?: number }) {
  const { subscriptions, profiles } = await collections();
  const filter: Record<string, unknown> = {};
  if (tab === "active") Object.assign(filter, { status: "paid", startsAt: { $lte: now }, expiresAt: { $gt: now } });
  if (tab === "expired") Object.assign(filter, { status: "paid", expiresAt: { $lte: now } });
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    const [byProfile, byUser] = await Promise.all([
      profiles.find({ "profile.name": pattern }, { projection: { _id: 1 } }).limit(200).toArray(),
      users().find({ $or: [{ email: pattern }, { name: pattern }] }, { projection: { _id: 1 } }).limit(200).toArray(),
    ]);
    filter.$or = [
      { _id: pattern },
      { packageName: pattern },
      { userId: { $in: [...byProfile.map((p) => p._id), ...byUser.map((u) => String(u._id))] } },
    ];
  }
  const sort: Record<string, -1> = tab === "payments" ? { createdAt: -1 } : { expiresAt: -1 };
  const subs = await subscriptions.find(filter).sort(sort).limit(limit).toArray();
  let rows = await withStudents(subs, now);
  // "Expired" means the student has nothing active now, not just an old payment.
  if (tab === "expired") {
    const active = new Set(
      (await subscriptions.find({ userId: { $in: rows.map((r) => r.userId) }, status: "paid", expiresAt: { $gt: now } }).toArray()).map((s) => s.userId),
    );
    const seen = new Set<string>();
    rows = rows.filter((r) => !active.has(r.userId) && !seen.has(r.userId) && seen.add(r.userId));
  }
  return rows;
}

export async function paymentStats(now: Date) {
  const { subscriptions } = await collections();
  const monthStart = new Date(`${new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(now).slice(0, 7)}-01T00:00:00+01:00`);
  const [revenue, active, expiring, everPaid] = await Promise.all([
    subscriptions.aggregate<{ total: number }>([{ $match: { status: "paid", paidAt: { $gte: monthStart } } }, { $group: { _id: null, total: { $sum: "$amount" } } }]).toArray(),
    subscriptions.distinct("userId", { status: "paid", startsAt: { $lte: now }, expiresAt: { $gt: now } }),
    // Active now and ending within 7 days, with no renewal after it.
    subscriptions.distinct("userId", { status: "paid", startsAt: { $lte: now }, expiresAt: { $gt: now, $lte: new Date(now.getTime() + 7 * DAY_MS) } }),
    subscriptions.distinct("userId", { status: "paid" }),
  ]);
  const renewed = new Set(
    await subscriptions.distinct("userId", { userId: { $in: expiring }, status: "paid", expiresAt: { $gt: new Date(now.getTime() + 7 * DAY_MS) } }),
  );
  const activeSet = new Set(active);
  const futureOnly = new Set(await subscriptions.distinct("userId", { status: "paid", startsAt: { $gt: now } }));
  return {
    revenueThisMonth: revenue[0]?.total ?? 0,
    activeSubscribers: active.length,
    expiringIn7Days: expiring.filter((u) => !renewed.has(u)).length,
    expiredSubscribers: everPaid.filter((u) => !activeSet.has(u) && !futureOnly.has(u)).length,
  };
}

/* ---------------- Overview ---------------- */

export async function overviewStats(now: Date, days: number) {
  const { subscriptions, classes } = await collections();
  const from = new Date(now.getTime() - days * DAY_MS);
  const before = new Date(from.getTime() - days * DAY_MS);
  const studentFilter = { role: { $nin: ["teacher", "admin"] } };
  const weekStart = startOfWeek(now);
  const weekEnd = new Date(weekStart.getTime() + 7 * DAY_MS);

  const [signups, prevSignups, revenue, active, weekClasses, subjectRows] = await Promise.all([
    users().countDocuments({ ...studentFilter, createdAt: { $gte: from } }),
    users().countDocuments({ ...studentFilter, createdAt: { $gte: before, $lt: from } }),
    subscriptions.aggregate<{ total: number }>([{ $match: { status: "paid", paidAt: { $gte: from } } }, { $group: { _id: null, total: { $sum: "$amount" } } }]).toArray(),
    subscriptions.distinct("userId", { status: "paid", startsAt: { $lte: now }, expiresAt: { $gt: now } }),
    classes.find({ startsAt: { $gte: weekStart, $lt: weekEnd }, published: { $ne: false } }, { projection: { link: 1 } }).toArray(),
    subscriptions
      .aggregate<{ _id: SubjectId; n: number }>([
        { $match: { status: "paid", startsAt: { $lte: now }, expiresAt: { $gt: now } } },
        { $unwind: "$subjects" },
        { $group: { _id: "$subjects", users: { $addToSet: "$userId" } } },
        { $project: { n: { $size: "$users" } } },
        { $sort: { n: -1 } },
        { $limit: 5 },
      ])
      .toArray(),
  ]);

  // Sign-ups and revenue for each of the last 6 weeks (oldest first).
  const weeks = await Promise.all(
    Array.from({ length: 6 }, async (_, i) => {
      const start = new Date(weekStart.getTime() - (5 - i) * 7 * DAY_MS);
      const end = new Date(start.getTime() + 7 * DAY_MS);
      const [n, r] = await Promise.all([
        users().countDocuments({ ...studentFilter, createdAt: { $gte: start, $lt: end } }),
        subscriptions.aggregate<{ total: number }>([{ $match: { status: "paid", paidAt: { $gte: start, $lt: end } } }, { $group: { _id: null, total: { $sum: "$amount" } } }]).toArray(),
      ]);
      return { start, signups: n, revenue: r[0]?.total ?? 0 };
    }),
  );

  return {
    signups,
    prevSignups,
    revenue: revenue[0]?.total ?? 0,
    activeSubscribers: active.length,
    classesThisWeek: weekClasses.length,
    classesWithLink: weekClasses.filter((c) => c.link).length,
    topSubjects: subjectRows,
    weeks,
  };
}

/* ---------------- Timetable ---------------- */

/** Monday 00:00 in Nigeria of the week that contains `date`. */
export function startOfWeek(date: Date) {
  const key = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(date);
  const midnight = new Date(`${key}T00:00:00+01:00`);
  const weekday = new Date(`${key}T12:00:00Z`).getUTCDay(); // 0 = Sunday
  return new Date(midnight.getTime() - ((weekday + 6) % 7) * DAY_MS);
}

export async function getWeekClasses(weekStart: Date, exam?: ExamCode) {
  const { classes } = await collections();
  const filter: Record<string, unknown> = { startsAt: { $gte: weekStart, $lt: new Date(weekStart.getTime() + 7 * DAY_MS) } };
  if (exam) filter.exams = exam;
  return classes.find(filter).sort({ startsAt: 1 }).toArray();
}

export async function getAdminClass(id: string) {
  if (!ObjectId.isValid(id)) return null;
  const { classes } = await collections();
  return classes.findOne({ _id: new ObjectId(id) });
}

/**
 * Pairs of classes that overlap in time and share a teacher or an exam (so a
 * student of that exam could not attend both). Returns the ids involved.
 */
export function findClashes(list: ClassDoc[]) {
  const clashes = new Map<string, ClassDoc[]>();
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      if (b.startsAt >= a.endsAt) continue;
      if (a.startsAt >= b.endsAt) continue;
      const sameTeacher = (a.teacherId && a.teacherId === b.teacherId) || a.teacherName === b.teacherName;
      const sharedExam = a.exams.some((e) => b.exams.includes(e));
      if (!sameTeacher && !sharedExam) continue;
      clashes.set(String(a._id), [...(clashes.get(String(a._id)) ?? []), b]);
      clashes.set(String(b._id), [...(clashes.get(String(b._id)) ?? []), a]);
    }
  }
  return clashes;
}

export async function listPendingRequests() {
  const { classRequests } = await collections();
  return classRequests.find({ status: "pending" }).sort({ createdAt: 1 }).limit(20).toArray();
}

/* ---------------- Announcements ---------------- */

export async function listAnnouncements() {
  const { announcements } = await collections();
  return announcements.find().sort({ status: 1, sentAt: -1, createdAt: -1 }).limit(30).toArray();
}

/**
 * Email recipients for each choice, so the form can show "N people will
 * receive this" as the admin changes it. Students are counted per exam of
 * their active package.
 */
export async function recipientCounts(now: Date) {
  const { subscriptions } = await collections();
  const [allStudents, teachers, byExam] = await Promise.all([
    users().countDocuments({ role: { $nin: ["teacher", "admin"] } }),
    users().countDocuments({ role: "teacher" }),
    Promise.all(
      EXAMS.map(async (exam) => [exam, (await subscriptions.distinct("userId", { status: "paid", startsAt: { $lte: now }, expiresAt: { $gt: now }, exams: exam })).length] as const),
    ),
  ]);
  return { allStudents, teachers, studentsByExam: Object.fromEntries(byExam) as Record<ExamCode, number> };
}

/** Email addresses for an announcement. Parents have phone numbers only (SMS later). */
export async function announcementEmails(audience: string[], exam: ExamCode | undefined, now: Date) {
  const { subscriptions } = await collections();
  const emails = new Set<string>();
  if (audience.includes("students")) {
    if (exam) {
      const ids = await subscriptions.distinct("userId", { status: "paid", startsAt: { $lte: now }, expiresAt: { $gt: now }, exams: exam });
      const rows = await users().find({ _id: { $in: ids.filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id)) } }, { projection: { email: 1 } }).toArray();
      rows.forEach((u) => emails.add(u.email));
    } else {
      (await users().find({ role: { $nin: ["teacher", "admin"] } }, { projection: { email: 1 } }).toArray()).forEach((u) => emails.add(u.email));
    }
  }
  if (audience.includes("teachers")) {
    (await users().find({ role: "teacher" }, { projection: { email: 1 } }).toArray()).forEach((u) => emails.add(u.email));
  }
  return [...emails];
}
