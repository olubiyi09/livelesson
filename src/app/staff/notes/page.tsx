import type { Metadata } from "next";
import { Suspense } from "react";
import { deleteNoteAction } from "@/app/staff/actions";
import { AdminBody, AdminHeader, Card, Skeleton, StatusChip } from "@/components/admin/parts";
import { classTitle } from "@/components/student/parts";
import { fileSize } from "@/components/teacher/parts";
import { UploadNoteForm } from "@/components/teacher/UploadNoteForm";
import { Icon, icons } from "@/components/ui/Icon";
import { MAX_NOTE_BYTES, MAX_NOTE_LABEL } from "@/lib/notes/files";
import { SUBJECTS } from "@/lib/subjects";
import { getTeacher } from "@/lib/teacher/context";
import { getTeacherClasses, getTeacherNotes, recentMeetings } from "@/lib/teacher/data";
import { formatTime, relativeDay } from "@/lib/time";

export const metadata: Metadata = { title: "Class notes – LiveLesson teacher" };

export default function TeacherNotesPage({ searchParams }: PageProps<"/staff/notes">) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Notes searchParams={searchParams} />
    </Suspense>
  );
}

async function Notes({ searchParams }: Pick<PageProps<"/staff/notes">, "searchParams">) {
  const { user, now } = await getTeacher();
  const params = await searchParams;
  const [classes, notes] = await Promise.all([getTeacherClasses(user.id), getTeacherNotes(user.id)]);
  // Meetings from the last 3 weeks that have started, newest first (the upload route accepts the same window).
  const meetings = recentMeetings(classes, notes, now, 21);
  const value = (m: (typeof meetings)[number]) => `${m.session._id}:${m.session.startsAt.getTime()}`;
  const firstMissing = meetings.find((m) => m.ended && !m.notes.length);
  const selected = typeof params.meeting === "string" && meetings.some((m) => value(m) === params.meeting) ? params.meeting : firstMissing && value(firstMissing);

  return (
    <>
      <AdminHeader title="Class notes" intro="After class, save the board as a PDF and upload it here. Students find it under the subject." />
      <AdminBody>
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px] xl:items-start">
          <div className="flex min-w-0 flex-col gap-4">
            <Card className="flex flex-col">
              <h2 className="border-b border-line pb-3 text-[17px]">Recent classes</h2>
              {meetings.length ? (
                <ul>
                  {meetings.map((m) => (
                    <li key={value(m)} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line py-3 last:border-b-0">
                      <div className="min-w-0 flex-1">
                        <b className="block text-[14px]">{classTitle(m.session)}</b>
                        <span className="text-[12.5px] text-muted">
                          {relativeDay(m.session.startsAt, now)} · {formatTime(m.session.startsAt)} · {m.session.exams.join(" + ")}
                        </span>
                      </div>
                      {m.notes.length ? (
                        <StatusChip tone="green">Uploaded{m.notes[0].pages ? ` · ${m.notes[0].pages} pages` : ""}</StatusChip>
                      ) : m.ended ? (
                        <StatusChip tone="yellow">Needs notes</StatusChip>
                      ) : (
                        <StatusChip tone="stone">In class now</StatusChip>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="pt-3 text-[13px] text-muted">Your classes from the last 3 weeks show here.</p>
              )}
            </Card>

            <Card className="flex flex-col">
              <h2 className="border-b border-line pb-3 text-[17px]">Your uploads</h2>
              {notes.length ? (
                <ul>
                  {notes.map((n) => (
                    <li key={String(n._id)} className="flex items-center gap-3 border-b border-line py-3 last:border-b-0">
                      <span aria-hidden="true" className="grid size-10 flex-none place-items-center rounded-lg bg-stone-soft">
                        <Icon d={icons.file} className="size-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <a href={n.fileUrl} target="_blank" rel="noopener" className="block truncate text-[14px] font-semibold hover:underline">
                          {n.title}
                        </a>
                        <span className="block truncate text-[12.5px] text-muted">
                          {SUBJECTS[n.subject].name} · {n.kind === "material" ? "Extra material" : "Class notes"} · {relativeDay(n.uploadedAt, now)}
                          {n.pages ? ` · ${n.pages} pages` : ""}
                          {n.size ? ` · ${fileSize(n.size)}` : ""}
                        </span>
                      </div>
                      <form action={deleteNoteAction}>
                        <input type="hidden" name="id" value={String(n._id)} />
                        <button
                          type="submit"
                          aria-label={`Remove ${n.title}`}
                          className="min-h-11 px-1 text-[13px] font-semibold text-muted underline hover:text-danger"
                        >
                          Remove
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="pt-3 text-[13px] text-muted">Notes you upload show here. You can remove them at any time.</p>
              )}
            </Card>
          </div>

          <Card className="flex flex-col gap-3.5">
            <div>
              <h2 className="text-[17px]">Upload class notes</h2>
              <p className="text-[13px] text-muted">The PDF saved from your class board.</p>
            </div>
            <UploadNoteForm
              key={selected ?? "first"}
              selected={selected}
              maxBytes={MAX_NOTE_BYTES}
              maxLabel={MAX_NOTE_LABEL}
              meetings={meetings.map((m) => ({
                value: value(m),
                label: `${SUBJECTS[m.session.subject].name} · ${relativeDay(m.session.startsAt, now)}, ${formatTime(m.session.startsAt)}${m.notes.length ? " (has notes)" : ""}`,
                title: m.session.topic || SUBJECTS[m.session.subject].name,
              }))}
            />
          </Card>
        </div>
      </AdminBody>
    </>
  );
}
