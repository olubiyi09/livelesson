"use server";

import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/forms/form-state";
import { getAdmin } from "@/lib/admin/context";
import { announcementEmails, getExamSubjects, getUserRecord } from "@/lib/admin/data";
import { PERIODS } from "@/lib/admin/periods";
import { issueStaffAccount } from "@/lib/auth/staff";
import { collections, type ClassDoc } from "@/lib/db/collections";
import { isEmailConfigured, sendEmail, sendEmails } from "@/lib/email/send";
import { EXAMS, isExamCode, type ExamCode } from "@/lib/exams";
import { requestOrigin } from "@/lib/request";
import { SUBJECTS, isSubjectId, type SubjectId } from "@/lib/subjects";
import { DAY_MS, formatTime, formatShortDate } from "@/lib/time";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const subjectsFrom = (fd: FormData) => [...new Set(fd.getAll("subjects").map(String).filter(isSubjectId))];
const examsFrom = (fd: FormData) => [...new Set(fd.getAll("exams").map(String).filter(isExamCode))];

/* ---------------- Teachers ---------------- */

async function sendStaffPassword(email: string, name: string, tempPassword: string, created: boolean) {
  const origin = await requestOrigin();
  await sendEmail({
    to: email,
    subject: created ? "You have been invited to teach on LessonLive" : "Your new LessonLive password",
    text: `Hello ${name},\n\n${created ? "An admin has added you as a teacher on LessonLive." : "An admin has reset your LessonLive password."}\n\nLog in at ${origin}/staff/login with:\nEmail: ${email}\nTemporary password: ${tempPassword}\n\nYou will choose your own password when you log in.`,
  });
}

/** The password is shown on screen only when it could not be emailed. */
function passwordNotice(name: string, tempPassword: string, what: string) {
  return isEmailConfigured()
    ? `${what} We emailed ${name} a temporary password.`
    : `${what} Email is not set up yet, so give ${name} this temporary password yourself: ${tempPassword}`;
}

export async function inviteTeacherAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await getAdmin();
  const name = str(fd, "name");
  const email = str(fd, "email").toLowerCase();
  const subjects = subjectsFrom(fd);
  const values = { name, email, subjects };
  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "Enter their full name.";
  if (!EMAIL_RE.test(email)) fieldErrors.email = "Enter a valid email address.";
  if (!subjects.length) fieldErrors.subjects = "Choose at least one subject.";
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  const result = await issueStaffAccount({ email, name, role: "teacher" });
  if (!result.ok) return { fieldErrors: { email: result.error }, values };
  const { staff } = await collections();
  const now = new Date();
  await staff.updateOne(
    { _id: result.userId },
    { $set: { subjects, lastInviteAt: now }, $setOnInsert: { invitedAt: now } },
    { upsert: true },
  );
  await sendStaffPassword(email, name, result.tempPassword, result.created);
  revalidatePath("/admin/teachers");
  return { notice: passwordNotice(name, result.tempPassword, result.created ? "Invite sent." : "Teacher updated.") };
}

/** "Reset password" and "Resend invite": a new temporary password. */
export async function resetTeacherPasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await getAdmin();
  const user = await getUserRecord(str(fd, "userId"));
  if (!user || user.role !== "teacher") return { error: "That teacher no longer exists." };
  const result = await issueStaffAccount({ email: user.email, role: "teacher" });
  if (!result.ok) return { error: result.error };
  const { staff } = await collections();
  await staff.updateOne({ _id: result.userId }, { $set: { lastInviteAt: new Date() }, $setOnInsert: { subjects: [], invitedAt: new Date() } }, { upsert: true });
  await sendStaffPassword(user.email, user.name, result.tempPassword, false);
  revalidatePath("/admin/teachers");
  return { notice: passwordNotice(user.name, result.tempPassword, "New password made.") };
}

/* ---------------- Subjects ---------------- */

async function saveExamSubjects(exam: ExamCode, change: (s: { subjects: SubjectId[]; required: SubjectId[] }) => void) {
  const all = await getExamSubjects();
  const current = { subjects: [...all[exam].subjects], required: [...all[exam].required] };
  change(current);
  current.required = current.required.filter((s) => current.subjects.includes(s));
  const { examSubjects } = await collections();
  await examSubjects.updateOne({ _id: exam }, { $set: { ...current, updatedAt: new Date() } }, { upsert: true });
  revalidatePath("/admin/subjects");
  revalidatePath("/admin/packages");
}

export async function addExamSubjectAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await getAdmin();
  const exam = str(fd, "exam");
  const subject = str(fd, "subject");
  if (!isExamCode(exam) || !isSubjectId(subject)) return { error: "Choose a subject to add." };
  await saveExamSubjects(exam, (s) => {
    if (!s.subjects.includes(subject)) s.subjects.push(subject);
  });
  return { notice: `${SUBJECTS[subject].name} added to ${exam}.` };
}

export async function removeExamSubjectAction(fd: FormData) {
  await getAdmin();
  const exam = str(fd, "exam");
  const subject = str(fd, "subject");
  if (!isExamCode(exam) || !isSubjectId(subject)) return;
  await saveExamSubjects(exam, (s) => {
    s.subjects = s.subjects.filter((x) => x !== subject);
  });
}

export async function toggleRequiredSubjectAction(fd: FormData) {
  await getAdmin();
  const exam = str(fd, "exam");
  const subject = str(fd, "subject");
  if (!isExamCode(exam) || !isSubjectId(subject)) return;
  await saveExamSubjects(exam, (s) => {
    s.required = s.required.includes(subject) ? s.required.filter((x) => x !== subject) : [...s.required, subject];
  });
}

/* ---------------- Packages ---------------- */

export async function savePackageAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await getAdmin();
  const id = str(fd, "id");
  const name = str(fd, "name");
  const exams = examsFrom(fd);
  const subjects = subjectsFrom(fd);
  const priceText = str(fd, "price").replace(/[,\s₦]/g, "");
  const price = Number(priceText);
  const period = PERIODS.find((p) => p.value === str(fd, "period"));
  const active = fd.get("active") === "on";
  const values = { id, name, exams, subjects, price: priceText, period: str(fd, "period"), active: active ? "on" : "" };

  const fieldErrors: Record<string, string> = {};
  if (name.length < 2 || name.length > 60) fieldErrors.name = "Enter a package name (up to 60 characters).";
  if (!exams.length) fieldErrors.exams = "Choose at least one exam.";
  if (!subjects.length) fieldErrors.subjects = "Choose at least one subject.";
  if (!priceText || !Number.isInteger(price) || price < 100 || price > 10_000_000) fieldErrors.price = "Enter the price in naira, e.g. 15000.";
  if (!period) fieldErrors.period = "Choose how long it lasts.";
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  const { packages } = await collections();
  const doc = {
    name,
    exams: EXAMS.filter((e) => exams.includes(e)),
    subjects,
    price,
    periodLabel: period!.label.toLowerCase(),
    durationDays: Number(period!.value),
    active,
  };
  let savedId = id;
  if (id) {
    // Students who already paid keep what they bought: their subscription has its own copy.
    const res = await packages.updateOne({ _id: id }, { $set: doc, $unset: { sample: "" } });
    if (!res.matchedCount) return { error: "That package no longer exists.", values };
  } else {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "package";
    const taken = await packages.countDocuments({ _id: { $regex: `^${slug}` } });
    const count = await packages.countDocuments();
    savedId = taken ? `${slug}-${taken + 1}` : slug;
    await packages.insertOne({ _id: savedId, ...doc, sort: count + 1, createdAt: new Date() });
  }
  revalidatePath("/admin/packages");
  redirect(`/admin/packages?saved=${encodeURIComponent(savedId)}`);
}

export async function setPackageActiveAction(id: string, active: boolean) {
  await getAdmin();
  const { packages } = await collections();
  await packages.updateOne({ _id: id }, { $set: { active } });
  revalidatePath("/admin/packages");
}

/* ---------------- Timetable ---------------- */

const REPEAT_WEEKS = 12;

export async function addClassAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await getAdmin();
  const subject = str(fd, "subject");
  const exams = examsFrom(fd);
  const teacherId = str(fd, "teacherId");
  const day = str(fd, "day"); // YYYY-MM-DD
  const time = str(fd, "time"); // HH:MM
  const duration = Number(str(fd, "duration") || 60);
  const topic = str(fd, "topic").slice(0, 80);
  const link = str(fd, "link");
  const weekly = fd.get("weekly") === "on";
  const values = { subject, exams, teacherId, day, time, duration: String(duration), topic, link, weekly: weekly ? "on" : "" };

  const fieldErrors: Record<string, string> = {};
  if (!isSubjectId(subject)) fieldErrors.subject = "Choose a subject.";
  if (!exams.length) fieldErrors.exams = "Choose at least one exam.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) fieldErrors.day = "Choose a day.";
  if (!/^\d{2}:\d{2}$/.test(time)) fieldErrors.time = "Choose a time.";
  if (![30, 45, 60, 90, 120].includes(duration)) fieldErrors.duration = "Choose how long the class is.";
  if (link && !/^https:\/\/\S+$/i.test(link)) fieldErrors.link = "Paste the full link, starting with https://";
  const teacher = await getUserRecord(teacherId);
  if (!teacher || teacher.role !== "teacher") fieldErrors.teacherId = "Choose a teacher.";
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  const first = new Date(`${day}T${time}:00+01:00`);
  const seriesId = weekly ? new ObjectId() : undefined;
  const now = new Date();
  const docs: ClassDoc[] = Array.from({ length: weekly ? REPEAT_WEEKS : 1 }, (_, i) => {
    const startsAt = new Date(first.getTime() + i * 7 * DAY_MS);
    return {
      _id: new ObjectId(),
      subject: subject as SubjectId,
      topic,
      exams: EXAMS.filter((e) => exams.includes(e)),
      teacherName: teacher!.name,
      teacherId,
      startsAt,
      endsAt: new Date(startsAt.getTime() + duration * 60_000),
      published: false,
      ...(seriesId ? { seriesId } : {}),
      ...(link ? { link } : {}),
      createdAt: now,
    };
  });

  // A teacher cannot be in two classes at once.
  const { classes } = await collections();
  const busy = await classes
    .find({
      teacherId,
      $or: docs.map((d) => ({ startsAt: { $lt: d.endsAt }, endsAt: { $gt: d.startsAt } })),
    })
    .limit(1)
    .toArray();
  if (busy[0]) {
    return {
      error: `${teacher!.name} already teaches ${SUBJECTS[busy[0].subject].name} on ${formatShortDate(busy[0].startsAt)} at ${formatTime(busy[0].startsAt)}.`,
      values,
    };
  }
  await classes.insertMany(docs);
  revalidatePath("/admin/timetable");
  return {
    notice: `Added ${weekly ? `${REPEAT_WEEKS} weekly classes` : "the class"} as a draft. Students see it after you publish the week.`,
  };
}

/** Publishes the drafts in one week, so students see them. */
export async function publishWeekAction(fd: FormData) {
  await getAdmin();
  const start = new Date(str(fd, "weekStart"));
  if (Number.isNaN(start.getTime())) return;
  const { classes } = await collections();
  await classes.updateMany(
    { published: false, startsAt: { $gte: start, $lt: new Date(start.getTime() + 7 * DAY_MS) } },
    { $set: { published: true } },
  );
  revalidatePath("/admin/timetable");
}

export async function updateClassAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await getAdmin();
  const id = str(fd, "id");
  const topic = str(fd, "topic").slice(0, 80);
  const link = str(fd, "link");
  if (link && !/^https:\/\/\S+$/i.test(link)) return { fieldErrors: { link: "Paste the full link, starting with https://" } };
  if (!ObjectId.isValid(id)) return { error: "That class no longer exists." };
  const { classes } = await collections();
  await classes.updateOne({ _id: new ObjectId(id) }, link ? { $set: { topic, link } } : { $set: { topic }, $unset: { link: "" } });
  revalidatePath("/admin/timetable");
  return { notice: "Class saved." };
}

export async function deleteClassAction(fd: FormData) {
  await getAdmin();
  const id = str(fd, "id");
  if (!ObjectId.isValid(id)) return;
  const { classes } = await collections();
  const cls = await classes.findOne({ _id: new ObjectId(id) });
  if (!cls) return;
  if (fd.get("scope") === "series" && cls.seriesId) {
    // This class and the later ones in the series; past classes stay as a record.
    await classes.deleteMany({ seriesId: cls.seriesId, startsAt: { $gte: cls.startsAt } });
  } else {
    await classes.deleteOne({ _id: cls._id });
  }
  revalidatePath("/admin/timetable");
}

export async function decideRequestAction(fd: FormData) {
  await getAdmin();
  const id = str(fd, "id");
  const approve = fd.get("decision") === "approve";
  if (!ObjectId.isValid(id)) return;
  const { classRequests, classes } = await collections();
  const req = await classRequests.findOne({ _id: new ObjectId(id), status: "pending" });
  if (!req) return;
  if (approve) {
    const seriesId = req.weekly ? new ObjectId() : undefined;
    await classes.insertMany(
      Array.from({ length: req.weekly ? REPEAT_WEEKS : 1 }, (_, i) => {
        const startsAt = new Date(req.startsAt.getTime() + i * 7 * DAY_MS);
        return {
          _id: new ObjectId(),
          subject: req.subject,
          topic: "",
          exams: [req.exam],
          teacherName: req.teacherName,
          teacherId: req.teacherId,
          startsAt,
          endsAt: new Date(startsAt.getTime() + req.durationMinutes * 60_000),
          published: false,
          ...(seriesId ? { seriesId } : {}),
          createdAt: new Date(),
        };
      }),
    );
  }
  await classRequests.updateOne({ _id: req._id }, { $set: { status: approve ? "approved" : "declined" } });
  revalidatePath("/admin/timetable");
}

/* ---------------- Announcements ---------------- */

export async function saveAnnouncementAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { now } = await getAdmin();
  const title = str(fd, "title");
  const body = str(fd, "body");
  const audience = fd.getAll("audience").map(String).filter((a): a is "students" | "teachers" => a === "students" || a === "teachers");
  const examValue = str(fd, "exam");
  const exam = isExamCode(examValue) ? examValue : undefined;
  const inApp = fd.get("inApp") === "on";
  const email = fd.get("email") === "on";
  const send = fd.get("intent") === "send";
  const values = { title, body, audience, exam: examValue, inApp: inApp ? "on" : "", email: email ? "on" : "" };

  const fieldErrors: Record<string, string> = {};
  if (title.length < 3 || title.length > 80) fieldErrors.title = "Write a short title (up to 80 characters).";
  if (body.length < 5 || body.length > 2000) fieldErrors.body = "Write the message (up to 2,000 characters).";
  if (send && !audience.length) fieldErrors.audience = "Choose who it goes to.";
  if (send && !inApp && !email) fieldErrors.channels = "Choose in-app, email or both.";
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  let emailCount = 0;
  if (send && email) {
    const to = await announcementEmails(audience, exam, now);
    emailCount = await sendEmails(to.map((address) => ({ to: address, subject: title, text: `${body}\n\n— LessonLive` })));
  }
  const { announcements } = await collections();
  await announcements.insertOne({
    _id: new ObjectId(),
    title,
    body,
    audience,
    ...(exam ? { exam } : {}),
    inApp,
    email,
    status: send ? "sent" : "draft",
    ...(send ? { sentAt: now, emailCount } : {}),
    createdAt: now,
  });
  revalidatePath("/admin/announcements");
  if (!send) return { notice: "Draft saved." };
  const emailNote = email ? (isEmailConfigured() ? ` ${emailCount} emails sent.` : " Email is not set up yet, so no emails went out.") : "";
  return { notice: `Announcement sent.${inApp ? " Students see it on their home page." : ""}${emailNote}` };
}

export async function sendDraftAction(fd: FormData) {
  const { now } = await getAdmin();
  const id = str(fd, "id");
  if (!ObjectId.isValid(id)) return;
  const { announcements } = await collections();
  const draft = await announcements.findOne({ _id: new ObjectId(id), status: "draft" });
  if (!draft || !draft.audience.length || (!draft.inApp && !draft.email)) return;
  let emailCount = 0;
  if (draft.email) {
    const to = await announcementEmails(draft.audience, draft.exam, now);
    emailCount = await sendEmails(to.map((address) => ({ to: address, subject: draft.title, text: `${draft.body}\n\n— LessonLive` })));
  }
  await announcements.updateOne({ _id: draft._id }, { $set: { status: "sent", sentAt: now, emailCount } });
  revalidatePath("/admin/announcements");
}

export async function deleteDraftAction(fd: FormData) {
  await getAdmin();
  const id = str(fd, "id");
  if (!ObjectId.isValid(id)) return;
  const { announcements } = await collections();
  await announcements.deleteOne({ _id: new ObjectId(id), status: "draft" });
  revalidatePath("/admin/announcements");
}

