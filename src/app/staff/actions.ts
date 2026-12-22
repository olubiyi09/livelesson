"use server";

import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/forms/form-state";
import { readSchedule, sessionsBetween, weeklyLabel } from "@/lib/classes";
import { collections, type ClassDoc } from "@/lib/db/collections";
import { isExamCode, type ExamCode } from "@/lib/exams";
import { deleteNoteFile } from "@/lib/notes/files";
import { HOUR_MS, hitRateLimit, waitText } from "@/lib/rate-limit";
import { SUBJECTS, isSubjectId, type SubjectId } from "@/lib/subjects";
import { getTeacher } from "@/lib/teacher/context";
import { findTeacherClash, getTeacherClass, getTeacherSubjects } from "@/lib/teacher/data";

/*
 * Every action starts with getTeacher(), which checks the session and the
 * role, and every write is filtered by the teacher's own id, so a teacher
 * cannot change another teacher's class even by editing the form.
 */

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

function refresh() {
  revalidatePath("/staff");
  revalidatePath("/staff/timetable");
}

/** A meeting link students open from the Join button. */
function checkLink(link: string): string | undefined {
  if (!link) return "Paste the class link.";
  if (link.length > 500) return "That link is too long.";
  try {
    const url = new URL(link);
    if (url.protocol !== "https:" || !url.hostname.includes(".")) return "Paste the full link, starting with https://";
  } catch {
    return "Paste the full link, starting with https://";
  }
}

export async function saveClassLinkAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { user } = await getTeacher();
  const classId = str(fd, "classId");
  const link = str(fd, "link");
  const values = { classId, link };
  const linkError = checkLink(link);
  if (linkError) return { fieldErrors: { link: linkError }, values };

  const cls = await getTeacherClass(user.id, classId);
  if (!cls) return { fieldErrors: { classId: "Choose one of your classes." }, values };

  const { classes } = await collections();
  await classes.updateOne({ _id: cls._id, teacherId: user.id }, { $set: { link } });
  refresh();
  return {
    notice: `Saved. Students of ${SUBJECTS[cls.subject].name} (${weeklyLabel(cls).replace(/^Every/, "every")}) see a Join button 15 minutes before each class.`,
    values,
  };
}

/** Teachers ask for a weekly slot; the admin approves it on the timetable. */
export async function requestClassAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { user, now } = await getTeacher();
  const subject = str(fd, "subject");
  const exam = str(fd, "exam");
  const schedule = readSchedule(fd);
  const values = { subject, exam, weekday: str(fd, "weekday"), time: str(fd, "time"), duration: str(fd, "duration") };

  const allowed = await getTeacherSubjects(user.id);
  const fieldErrors: Record<string, string> = { ...schedule.fieldErrors };
  if (!isSubjectId(subject) || !allowed.includes(subject)) fieldErrors.subject = "Choose one of your subjects.";
  if (!isExamCode(exam)) fieldErrors.exam = "Choose an exam.";
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  const limit = await hitRateLimit(`class-request:${user.id}`, 20, HOUR_MS);
  if (!limit.ok) return { error: `Too many requests. Try again in ${waitText(limit.retryInSeconds)}.`, values };

  const slot = { weekday: schedule.weekday, startMinute: schedule.startMinute, durationMinutes: schedule.durationMinutes };
  const clash = await findTeacherClash(user.id, slot);
  if (clash) {
    return { error: `You already teach ${SUBJECTS[clash.subject].name} ${weeklyLabel(clash).replace(/^Every/, "every")}. Choose another time.`, values };
  }

  const { classRequests } = await collections();
  const pending = await classRequests.countDocuments({ teacherId: user.id, status: "pending" });
  if (pending >= 5) return { error: "You have 5 requests waiting. Wait for the admin to answer them first.", values };

  // Stored as the first meeting's date and time; the admin's approval turns it into a weekly class.
  const firstMeeting = sessionsBetween([{ ...slot } as ClassDoc], now, 8).find((s) => s.startsAt > now)!;
  await classRequests.insertOne({
    _id: new ObjectId(),
    teacherId: user.id,
    teacherName: user.name,
    subject: subject as SubjectId,
    exam: exam as ExamCode,
    startsAt: firstMeeting.startsAt,
    durationMinutes: slot.durationMinutes,
    weekly: true,
    status: "pending",
    createdAt: now,
  });
  revalidatePath("/staff/timetable");
  revalidatePath("/admin/timetable");
  return { notice: `Sent to the admin: ${SUBJECTS[subject as SubjectId].name} for ${exam}, ${weeklyLabel(slot).replace(/^Every/, "every")}.` };
}

export async function cancelRequestAction(fd: FormData) {
  const { user } = await getTeacher();
  const id = str(fd, "id");
  if (!ObjectId.isValid(id)) return;
  const { classRequests } = await collections();
  await classRequests.deleteOne({ _id: new ObjectId(id), teacherId: user.id, status: "pending" });
  revalidatePath("/staff/timetable");
  revalidatePath("/admin/timetable");
}

/** Removes notes the teacher uploaded: students stop seeing them at once. */
export async function deleteNoteAction(fd: FormData) {
  const { user } = await getTeacher();
  const id = str(fd, "id");
  if (!ObjectId.isValid(id)) return;
  const { notes } = await collections();
  const note = await notes.findOne({ _id: new ObjectId(id), teacherId: user.id });
  if (!note) return;
  await notes.deleteOne({ _id: note._id, teacherId: user.id });
  if (note.fileId) await deleteNoteFile(note.fileId);
  revalidatePath("/staff/notes");
  revalidatePath("/staff");
}
