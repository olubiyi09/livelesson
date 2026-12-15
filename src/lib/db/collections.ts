import "server-only";
import type { Collection, ObjectId } from "mongodb";
import type { Guardian, Profile } from "@/lib/auth/types";
import type { ExamCode } from "@/lib/exams";
import type { SubjectId } from "@/lib/subjects";
import { getDb } from "./mongo";

/**
 * LessonLive's own collections. Better Auth keeps its own
 * (`user`, `session`, `account`, `verification`) in the same database.
 */

/** Sign-up details for one user. `_id` is the Better Auth user id. */
export type ProfileDoc = {
  _id: string;
  profile?: Profile;
  guardian?: Guardian;
  /** Class reminder emails. Missing means on. */
  emailReminders?: boolean;
  /** Classes the student turned the reminder off for. */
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

/** A package students subscribe to. Created by the admin (for now, scripts/seed-dev.mts). */
export type PackageDoc = {
  _id: string;
  name: string;
  exams: ExamCode[];
  subjects: SubjectId[];
  /** In naira. A package without a price cannot be bought yet. */
  price?: number;
  /** Shown as "Valid for one term". */
  periodLabel: string;
  /** How long one payment lasts. */
  durationDays: number;
  active: boolean;
  sort: number;
  /** Made by `npm run seed-dev`; removed when it runs again. */
  sample?: true;
  createdAt: Date;
};

/**
 * One payment for a package. `_id` is the payment reference sent to Paystack.
 * The package details are copied in, so later changes to the package do not
 * change what the student bought.
 */
export type SubscriptionDoc = {
  _id: string;
  userId: string;
  packageId: string;
  packageName: string;
  exams: ExamCode[];
  subjects: SubjectId[];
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
export type ClassDoc = {
  _id: ObjectId;
  subject: SubjectId;
  topic: string;
  /** Exams this class is for. Students see it if their package covers one of them. */
  exams: ExamCode[];
  teacherName: string;
  /** The teacher's user id, for classes added from the admin timetable. */
  teacherId?: string;
  startsAt: Date;
  endsAt: Date;
  /** false while a class is a draft in the timetable builder. Missing means published. */
  published?: boolean;
  /** Shared by the classes made from one "Repeat every week". */
  seriesId?: ObjectId;
  /** The teacher's meeting link (Zoom, Google Meet…). Set by the teacher before class. */
  link?: string;
  /** Made by `npm run seed-dev`; removed when it runs again. */
  sample?: true;
  createdAt: Date;
};

/** A PDF of class notes, or extra material, uploaded by a teacher. */
export type NoteDoc = {
  _id: ObjectId;
  subject: SubjectId;
  classId?: ObjectId;
  title: string;
  teacherName: string;
  kind: "note" | "material";
  fileName: string;
  fileUrl: string;
  pages?: number;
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
  /** Only students whose active package includes this exam. */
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
  classId: ObjectId;
  joinedAt: Date;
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

  indexesReady ??= Promise.all([
    otpSends.createIndex({ sentAt: 1 }, { expireAfterSeconds: 15 * 60 }),
    consents.createIndex({ userId: 1 }),
    subscriptions.createIndex({ userId: 1, status: 1, expiresAt: -1 }),
    classes.createIndex({ startsAt: 1 }),
    notes.createIndex({ subject: 1, uploadedAt: -1 }),
    joins.createIndex({ classId: 1, userId: 1 }),
    subscriptions.createIndex({ status: 1, paidAt: -1 }),
    classRequests.createIndex({ status: 1, createdAt: -1 }),
    announcements.createIndex({ status: 1, sentAt: -1 }),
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
  };
}
