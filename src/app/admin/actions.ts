"use server";

import { ObjectId } from "mongodb";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/forms/form-state";
import { getAdmin } from "@/lib/admin/context";
import { announcementEmails, getExamSubjects, getUserRecord } from "@/lib/admin/data";
import { PERIODS } from "@/lib/admin/periods";
import { TEMP_PASSWORD_DAYS } from "@/lib/auth/roles";
import { issueStaffAccount } from "@/lib/auth/staff";
import { minuteOfDay, readSchedule, weekdayOf, weeklyLabel } from "@/lib/classes";
import { collections } from "@/lib/db/collections";
import { isEmailConfigured, sendEmail, sendEmails } from "@/lib/email/send";
import { announcementEmail, staffPasswordEmail } from "@/lib/email/templates";
import { PLAN_ID, PLAN_TAG, getPlan } from "@/lib/plan";
import { EXAMS, isExamCode, type ExamCode } from "@/lib/exams";
import { requestOrigin } from "@/lib/request";
import { SUBJECTS, isSubjectId, type SubjectId } from "@/lib/subjects";
import { busyMessage, findTeacherClash } from "@/lib/teacher/data";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const subjectsFrom = (fd: FormData) => [...new Set(fd.getAll("subjects").map(String).filter(isSubjectId))];
const examsFrom = (fd: FormData) => [...new Set(fd.getAll("exams").map(String).filter(isExamCode))];

/* ---------------- Teachers ---------------- */

/** Emails the temporary password. True when the email was accepted for delivery. */
async function sendStaffPassword(email: string, name: string, tempPassword: string, role: "teacher" | "admin", created: boolean) {
  return sendEmail({
    to: email,
    ...staffPasswordEmail({
      name,
      email,
      role,
      tempPassword,
      loginUrl: `${await requestOrigin()}/staff/login`,
      expiresInDays: TEMP_PASSWORD_DAYS,
      kind: created ? "invite" : "reset",
    }),
  });
}

/** The password is shown on screen only when it could not be emailed. */
function passwordNotice(name: string, tempPassword: string, what: string, emailed: boolean) {
  const lasts = `It works for ${TEMP_PASSWORD_DAYS} days.`;
  if (emailed) return `${what} We emailed ${name} a temporary password. ${lasts}`;
  const why = isEmailConfigured() ? "The email could not be sent" : "Email is not set up yet";
  return `${what} ${why}, so give ${name} this temporary password yourself: ${tempPassword}. ${lasts}`;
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
  const emailed = await sendStaffPassword(email, result.name || name, result.tempPassword, result.role, result.created);
  revalidatePath("/admin/teachers");
  return { notice: passwordNotice(name, result.tempPassword, result.created ? "Teacher added." : "Teacher updated.", emailed) };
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
  const emailed = await sendStaffPassword(user.email, user.name, result.tempPassword, result.role, false);
  revalidatePath("/admin/teachers");
  return { notice: passwordNotice(user.name, result.tempPassword, "New password made.", emailed) };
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
  updateTag(PLAN_TAG); // the package card lists every subject on offer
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

/* ---------------- Subscription ---------------- */

/**
 * Saves the All-in-One package: name, price, how long it lasts and whether
 * students can subscribe. Exams and subjects are fixed (all of them).
 */
export async function saveSubscriptionAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await getAdmin();
  const name = str(fd, "name");
  const priceText = str(fd, "price").replace(/[,\s₦]/g, "");
  const price = Number(priceText);
  const period = PERIODS.find((p) => p.value === str(fd, "period"));
  const active = fd.get("active") === "on";
  const values = { name, price: priceText, period: str(fd, "period"), active: active ? "on" : "" };

  const fieldErrors: Record<string, string> = {};
  if (name.length < 2 || name.length > 40) fieldErrors.name = "Enter a name (up to 40 characters).";
  if (!priceText || !Number.isInteger(price) || price < 100 || price > 10_000_000) fieldErrors.price = "Enter the price in naira, e.g. 15000.";
  if (!period) fieldErrors.period = "Choose how long it lasts.";
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  const { packages } = await collections();
  const now = new Date();
  // Students who already paid keep what they bought: their payment has its own copy.
  await packages.updateOne(
    { _id: PLAN_ID },
    {
      $set: { name, price, periodLabel: period!.label.toLowerCase(), durationDays: Number(period!.value), active, updatedAt: now },
      $setOnInsert: { createdAt: now },
    },
    { upsert: true },
  );
  updateTag(PLAN_TAG);
  revalidatePath("/admin/subscription");
  redirect("/admin/subscription?saved=1");
}

/** The Active switch on the package card. */
export async function setSubscriptionActiveAction(active: boolean) {
  await getAdmin();
  const { packages } = await collections();
  const current = await getPlan();
  const now = new Date();
  await packages.updateOne(
    { _id: PLAN_ID },
    {
      $set: { active, updatedAt: now },
      $setOnInsert: { name: current.name, periodLabel: current.periodLabel, durationDays: current.durationDays, createdAt: now },
    },
    { upsert: true },
  );
  updateTag(PLAN_TAG);
  revalidatePath("/admin/subscription");
}

/* ---------------- Timetable ---------------- */

export async function addClassAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await getAdmin();
  const subject = str(fd, "subject");
  const exams = examsFrom(fd);
  const teacherId = str(fd, "teacherId");
  const topic = str(fd, "topic").slice(0, 80);
  const link = str(fd, "link");
  const schedule = readSchedule(fd);
  const values = { subject, exams, teacherId, weekday: str(fd, "weekday"), time: str(fd, "time"), duration: str(fd, "duration"), topic, link };

  const fieldErrors: Record<string, string> = { ...schedule.fieldErrors };
  if (!isSubjectId(subject)) fieldErrors.subject = "Choose a subject.";
  if (!exams.length) fieldErrors.exams = "Choose at least one exam.";
  if (link && !/^https:\/\/\S+$/i.test(link)) fieldErrors.link = "Paste the full link, starting with https://";
  const teacher = await getUserRecord(teacherId);
  if (!teacher || teacher.role !== "teacher") fieldErrors.teacherId = "Choose a teacher.";
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  const slot = { weekday: schedule.weekday, startMinute: schedule.startMinute, durationMinutes: schedule.durationMinutes };
  // A teacher cannot be in two classes at once.
  const busy = await findTeacherClash(teacherId, slot);
  if (busy) return { error: busyMessage(teacher!.name, busy), values };

  const { classes } = await collections();
  await classes.insertOne({
    _id: new ObjectId(),
    subject: subject as SubjectId,
    topic,
    exams: EXAMS.filter((e) => exams.includes(e)),
    teacherName: teacher!.name,
    teacherId,
    ...slot,
    published: false,
    ...(link ? { link } : {}),
    createdAt: new Date(),
  });
  revalidatePath("/admin/timetable");
  return {
    notice: `Added ${SUBJECTS[subject as SubjectId].name}, ${weeklyLabel(slot).replace(/^Every/, "every")}, as a draft. Students see it after you publish the timetable.`,
  };
}

/** Publishes every draft class, so students see them. */
export async function publishTimetableAction() {
  await getAdmin();
  const { classes } = await collections();
  await classes.updateMany({ published: false, weekday: { $gte: 1 } }, { $set: { published: true } });
  revalidatePath("/admin/timetable");
}

export async function updateClassAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await getAdmin();
  const id = str(fd, "id");
  const topic = str(fd, "topic").slice(0, 80);
  const link = str(fd, "link");
  const schedule = readSchedule(fd);
  const fieldErrors: Record<string, string> = { ...schedule.fieldErrors };
  if (link && !/^https:\/\/\S+$/i.test(link)) fieldErrors.link = "Paste the full link, starting with https://";
  if (Object.keys(fieldErrors).length) return { fieldErrors };
  if (!ObjectId.isValid(id)) return { error: "That class no longer exists." };

  const { classes } = await collections();
  const cls = await classes.findOne({ _id: new ObjectId(id) });
  if (!cls) return { error: "That class no longer exists." };
  const slot = { weekday: schedule.weekday, startMinute: schedule.startMinute, durationMinutes: schedule.durationMinutes };
  if (cls.teacherId) {
    const busy = await findTeacherClash(cls.teacherId, slot, cls._id);
    if (busy) return { error: busyMessage(cls.teacherName, busy) };
  }
  await classes.updateOne(
    { _id: cls._id },
    link ? { $set: { topic, link, ...slot } } : { $set: { topic, ...slot }, $unset: { link: "" } },
  );
  revalidatePath("/admin/timetable");
  return { notice: "Class saved." };
}

/** Removes a weekly class from the timetable (every week). */
export async function deleteClassAction(fd: FormData) {
  await getAdmin();
  const id = str(fd, "id");
  if (!ObjectId.isValid(id)) return;
  const { classes } = await collections();
  await classes.deleteOne({ _id: new ObjectId(id) });
  revalidatePath("/admin/timetable");
  redirect("/admin/timetable");
}

/** A teacher's request for a class slot. Approving adds it as a weekly draft on that weekday and time. */
export async function decideRequestAction(fd: FormData) {
  await getAdmin();
  const id = str(fd, "id");
  const approve = fd.get("decision") === "approve";
  if (!ObjectId.isValid(id)) return;
  const { classRequests, classes } = await collections();
  const req = await classRequests.findOne({ _id: new ObjectId(id), status: "pending" });
  if (!req) return;
  if (approve) {
    const minute = minuteOfDay(req.startsAt);
    await classes.insertOne({
      _id: new ObjectId(),
      subject: req.subject,
      topic: "",
      exams: [req.exam],
      teacherName: req.teacherName,
      teacherId: req.teacherId,
      weekday: weekdayOf(req.startsAt),
      startMinute: minute,
      durationMinutes: Math.min(req.durationMinutes, 24 * 60 - minute),
      published: false,
      createdAt: new Date(),
    });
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
  const subscribersOnly = fd.get("subscribersOnly") === "on";
  const inApp = fd.get("inApp") === "on";
  const email = fd.get("email") === "on";
  const send = fd.get("intent") === "send";
  const values = { title, body, audience, subscribersOnly: subscribersOnly ? "on" : "", inApp: inApp ? "on" : "", email: email ? "on" : "" };

  const fieldErrors: Record<string, string> = {};
  if (title.length < 3 || title.length > 80) fieldErrors.title = "Write a short title (up to 80 characters).";
  if (body.length < 5 || body.length > 2000) fieldErrors.body = "Write the message (up to 2,000 characters).";
  if (send && !audience.length) fieldErrors.audience = "Choose who it goes to.";
  if (send && !inApp && !email) fieldErrors.channels = "Choose in-app, email or both.";
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  let emailCount = 0;
  if (send && email) {
    const to = await announcementEmails(audience, subscribersOnly, now);
    const content = announcementEmail({ title, body });
    emailCount = await sendEmails(to.map((address) => ({ to: address, ...content })));
  }
  const { announcements } = await collections();
  await announcements.insertOne({
    _id: new ObjectId(),
    title,
    body,
    audience,
    ...(subscribersOnly ? { subscribersOnly } : {}),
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
    const to = await announcementEmails(draft.audience, Boolean(draft.subscribersOnly || draft.exam), now);
    const content = announcementEmail({ title: draft.title, body: draft.body });
    emailCount = await sendEmails(to.map((address) => ({ to: address, ...content })));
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

