import "server-only";
import type { Collection, ObjectId } from "mongodb";
import type { Guardian, Profile } from "@/lib/auth/types";
import type { ExamCode } from "@/lib/exams";
import type { SubjectId } from "@/lib/subjects";
import { getDb } from "./mongo";

/**
 * LiveLesson's own collections. Better Auth keeps its own
 * (`user`, `session`, `account`, `verification`) in the same database.
 */

/** Sign-up details for one user. `_id` is the Better Auth user id. */
export type ProfileDoc = {
  _id: string;
  profile?: Profile;
  guardian?: Guardian;
  /** Class reminder emails. Missing means on. */
  emailReminders?: boolean;
  /**
   * Classes the student gets a reminder email for (ids). A class is added
   * when they turn its reminder on, or the first time they join it.
   */
  remindersOn?: string[];
  /** Classes the student turned the reminder off for; joining does not turn these back on. */
  remindersOff?: string[];
  createdAt: Date;
  updatedAt: Date;
};

/** A parent or guardian consent request. `_id` is the hash of the link token. */
export type ConsentDoc = {
  _id: string;
  userId: string;
  phone: string;
  codeHash: string;
  codeSentAt: Date;
  codeExpiresAt: Date;
  attempts: number;
  createdAt: Date;
  /** When the link itself stops working. */
  expiresAt: Date;
  /** Kept as the record of consent (NDPA 2023). */
  givenAt?: Date;
  /** Where consent was given from, kept with givenAt as evidence. */
  givenFrom?: { ip: string; userAgent: string };
  /** Plain code and link, stored only outside production. */
  devCode?: string;
  devLink?: string;
};

/**
 * The last email code sent to an address. Used for the one-minute wait before
 * a new code. Deleted automatically after 15 minutes.
 */
export type OtpSendDoc = {
  _id: string;
  sentAt: Date;
  /** Plain code, stored only outside production so the screen can show it. */
  devCode?: string;
};

/**
 * The All-in-One package: the one subscription LiveLesson sells. It covers
 * every exam and every subject. `_id` is always "all-in-one" (see lib/plan.ts);
 * the admin edits it on the Subscription page.
 */
export type PackageDoc = {
  _id: string;
  name: string;
  /** In naira. Students cannot subscribe until the admin sets it. */
  price?: number;
  /** Shown as "Valid for one term". */
  periodLabel: string;
  /** How long one payment lasts. */
  durationDays: number;
  /** "Show to students". When off, nobody can subscribe or renew. */
  active: boolean;
  createdAt: Date;
  updatedAt?: Date;
};

/**
 * One payment for the subscription. `_id` is the payment reference sent to
 * Paystack. The name, price and length are copied in, so later changes to the
 * package do not change what the student bought. A paid one whose dates
 * include today gives the student every class and note.
 */
export type SubscriptionDoc = {
  _id: string;
  userId: string;
  packageId: string;
  packageName: string;
  amount: number;
  durationDays: number;
  status: "pending" | "paid" | "failed";
  /** "paystack", or "test" for the development payment page. */
  provider: "paystack" | "test";
  /** How they paid, from Paystack: card, bank_transfer, ussd… */
  channel?: string;
  /** Last 4 digits and type of the card, when paid by card. */
  cardLast4?: string;
  cardType?: string;
  createdAt: Date;
  paidAt?: Date;
  startsAt?: Date;
  expiresAt?: Date;
};

/** One live class on the timetable. */
/** 1 = Monday … 7 = Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/**
 * A weekly class: "every Monday at 5:00 pm for 1 hour". It repeats every week
 * until the admin deletes or unpublishes it. See src/lib/classes.ts for the
 * dated meetings students see (ClassSession).
 */
export type ClassDoc = {
  _id: ObjectId;
  subject: SubjectId;
  /** Optional, e.g. the course or this term's theme. Shown every week. */
  topic: string;
  /** Exams this class is for. Students filter their timetable by exam. */
  exams: ExamCode[];
  teacherName: string;
  /** The teacher's user id, for classes added from the admin timetable. */
  teacherId?: string;
  /** Day of the week in Nigeria. */
  weekday: Weekday;
  /** Start time in Nigeria, in minutes after midnight (5:00 pm = 1020). */
  startMinute: number;
  durationMinutes: number;
  /** false while a class is a draft in the timetable builder. Missing means published. */
  published?: boolean;
  /** The teacher's meeting link (Zoom, Google Meet…), usually the same every week. */
  link?: string;
  /** Made by `npm run seed-dev`; removed when it runs again. */
  sample?: true;
  createdAt: Date;
};

/** One week's meeting of a weekly class, with real times. Not stored. */
export type ClassSession = ClassDoc & { startsAt: Date; endsAt: Date };

/** A PDF of class notes, or extra material, uploaded by a teacher. */
export type NoteDoc = {
  _id: ObjectId;
  subject: SubjectId;
  classId?: ObjectId;
  title: string;
  teacherName: string;
  kind: "note" | "material";
  fileName: string;
  /** Where students open it: /api/notes/<id> for uploads, a public path for samples. */
  fileUrl: string;
  pages?: number;
  /** The uploading teacher's user id. Only they can remove it. */
  teacherId?: string;
  /** The PDF in GridFS (bucket "note_files"). Missing for samples. */
  fileId?: ObjectId;
  /** File size in bytes. */
  size?: number;
  /** Which week's meeting of the class the notes are from. */
  sessionStartsAt?: Date;
  /** Made by `npm run seed-dev`; removed when it runs again. */
  sample?: true;
  uploadedAt: Date;
};

/** Extra details for a teacher or admin. `_id` is the Better Auth user id. */
export type StaffDoc = {
  _id: string;
  subjects: SubjectId[];
  invitedAt: Date;
  /** Last time a temporary password was issued (invite, resend or reset). */
  lastInviteAt: Date;
};

/** The subjects one exam offers, set on the admin Subjects page. `_id` is the exam. */
export type ExamSubjectsDoc = {
  _id: ExamCode;
  subjects: SubjectId[];
  /** Subjects every student of this exam takes, e.g. Use of English for JAMB. */
  required: SubjectId[];
  updatedAt: Date;
};

/** A teacher asking for a new class slot. */
export type ClassRequestDoc = {
  _id: ObjectId;
  teacherId: string;
  teacherName: string;
  subject: SubjectId;
  exam: ExamCode;
  startsAt: Date;
  durationMinutes: number;
  weekly: boolean;
  status: "pending" | "approved" | "declined";
  createdAt: Date;
};

export type AnnouncementAudience = "students" | "parents" | "teachers";

/** A message from the admin to students, parents or teachers. */
export type AnnouncementDoc = {
  _id: ObjectId;
  title: string;
  body: string;
  audience: AnnouncementAudience[];
  /** Only students with an active subscription. */
  subscribersOnly?: boolean;
  /** Older announcements were limited to one exam; read as subscribersOnly. */
  exam?: ExamCode;
  inApp: boolean;
  email: boolean;
  status: "draft" | "sent";
  /** How many emails were sent. */
  emailCount?: number;
  createdAt: Date;
  sentAt?: Date;
};

/** A student tapping Join for a class. */
export type JoinDoc = {
  _id: ObjectId;
  userId: string;
  /** The weekly class. */
  classId: ObjectId;
  /** Which week's meeting they joined. */
  sessionStartsAt?: Date;
  joinedAt: Date;
};

/** A reminder email sent (or being sent) for one meeting. `_id` is "<class id>:<start ms>:<user id>". Deleted after 3 days. */
export type ReminderSendDoc = {
  _id: string;
  sentAt: Date;
};

/** One rate-limit counter (see lib/rate-limit.ts). Deleted automatically when it expires. */
export type RateLimitDoc = {
  _id: string;
  count: number;
  expiresAt: Date;
};

let indexesReady: Promise<unknown> | undefined;

export async function collections() {
  const db = getDb();
  const profiles: Collection<ProfileDoc> = db.collection("profiles");
  const consents: Collection<ConsentDoc> = db.collection("guardian_consents");
  const otpSends: Collection<OtpSendDoc> = db.collection("otp_sends");
  const packages: Collection<PackageDoc> = db.collection("packages");
  const subscriptions: Collection<SubscriptionDoc> = db.collection("subscriptions");
  const classes: Collection<ClassDoc> = db.collection("classes");
  const notes: Collection<NoteDoc> = db.collection("notes");
  const joins: Collection<JoinDoc> = db.collection("class_joins");
  const staff: Collection<StaffDoc> = db.collection("staff");
  const examSubjects: Collection<ExamSubjectsDoc> = db.collection("exam_subjects");
  const classRequests: Collection<ClassRequestDoc> = db.collection("class_requests");
  const announcements: Collection<AnnouncementDoc> = db.collection("announcements");
  const rateLimits: Collection<RateLimitDoc> = db.collection("rate_limits");
  const reminderSends: Collection<ReminderSendDoc> = db.collection("reminder_sends");

  indexesReady ??= Promise.all([
    otpSends.createIndex({ sentAt: 1 }, { expireAfterSeconds: 15 * 60 }),
    consents.createIndex({ userId: 1 }),
    subscriptions.createIndex({ userId: 1, status: 1, expiresAt: -1 }),
    classes.createIndex({ weekday: 1, startMinute: 1 }),
    notes.createIndex({ subject: 1, uploadedAt: -1 }),
    notes.createIndex({ teacherId: 1, uploadedAt: -1 }),
    classes.createIndex({ teacherId: 1 }),
    classRequests.createIndex({ teacherId: 1, status: 1 }),
    joins.createIndex({ classId: 1, userId: 1 }),
    subscriptions.createIndex({ status: 1, paidAt: -1 }),
    classRequests.createIndex({ status: 1, createdAt: -1 }),
    announcements.createIndex({ status: 1, sentAt: -1 }),
    rateLimits.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    reminderSends.createIndex({ sentAt: 1 }, { expireAfterSeconds: 3 * 24 * 60 * 60 }),
    profiles.createIndex({ remindersOn: 1 }),
  ]).catch((error) => {
    indexesReady = undefined;
    throw error;
  });
  await indexesReady;

  return {
    profiles,
    consents,
    otpSends,
    packages,
    subscriptions,
    classes,
    notes,
    joins,
    staff,
    examSubjects,
    classRequests,
    announcements,
    rateLimits,
    reminderSends,
  };
}
