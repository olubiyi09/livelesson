import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormSkeleton } from "@/components/auth/AuthParts";
import { NoPackageNotice } from "@/components/student/NoPackageNotice";
import { FileIcon } from "@/components/student/parts";
import { PageBody, PageHeader } from "@/components/student/StudentHeader";
import { SubjectIcon } from "@/components/student/SubjectIcon";
import { Chip } from "@/components/ui/Chip";
import { Icon, icons } from "@/components/ui/Icon";
import type { NoteDoc } from "@/lib/db/collections";
import { getStudent } from "@/lib/student/context";
import { getNotes } from "@/lib/student/data";
import { SUBJECTS, SUBJECT_IDS, type SubjectId } from "@/lib/subjects";
import { DAY_MS, relativeDay } from "@/lib/time";

export const metadata: Metadata = { title: "Notes – LiveLesson" };

export default function NotesPage({ searchParams }: PageProps<"/notes">) {
  return (
    <>
      <PageHeader>
        <h1 className="text-[22px]">Notes</h1>
      </PageHeader>
      <Suspense fallback={<div className="p-6"><FormSkeleton rows={4} /></div>}>
        <Notes searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

async function Notes({ searchParams }: Pick<PageProps<"/notes">, "searchParams">) {
  const { subscription, now } = await getStudent();
  if (!subscription) {
    return (
      <PageBody narrow>
        <NoPackageNotice what="your class notes" />
      </PageBody>
    );
  }
  const { q } = await searchParams;
  const search = typeof q === "string" ? q.trim().slice(0, 80) : "";
  const all = await getNotes({ search: search || undefined });

  const bySubject = new Map<SubjectId, NoteDoc[]>();
  for (const note of all) {
    if (!bySubject.has(note.subject)) bySubject.set(note.subject, []);
    bySubject.get(note.subject)!.push(note);
  }
  // Every subject is included: list the ones that have notes, in catalogue order.
  const subjects = SUBJECT_IDS.filter((s) => bySubject.has(s));

  return (
    <PageBody narrow>
      <form role="search" action="/notes" className="relative">
        <label htmlFor="notes-search" className="sr-only">
          Search notes and topics
        </label>
        <Icon d={icons.search} className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" />
        <input
          id="notes-search"
          name="q"
          type="search"
          defaultValue={search}
          placeholder="Search notes and topics"
          className="min-h-12 w-full rounded-xl border-[1.5px] border-field bg-white pr-4 pl-12 placeholder:text-placeholder text-[15px] focus:border-ink focus:outline-none"
        />
      </form>

      {search && (
        <p className="text-[13.5px] text-muted">
          {all.length ? `${plural(all.length, "result")} for “${search}”.` : `Nothing matches “${search}”.`}{" "}
          <Link href="/notes" className="font-semibold text-brand underline">
            Clear search
          </Link>
        </p>
      )}

      {!search && all.length === 0 && (
        <p className="rounded-2xl border border-line bg-white p-4 text-muted">
          After each class, your teacher uploads the notes as a PDF. They will appear here.
        </p>
      )}

      {subjects.map((subject, i) => {
        const items = bySubject.get(subject) ?? [];
        const notes = items.filter((n) => n.kind === "note");
        const materials = items.filter((n) => n.kind === "material");
        return (
          <details
            key={subject}
            id={subject}
            open={Boolean(search) || i === 0}
            className="group scroll-mt-4 rounded-2xl border border-line bg-white"
          >
            <summary className="flex min-h-[72px] cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
              <SubjectIcon subject={subject} />
              <span className="min-w-0 flex-1">
                <b className="block text-[16px]">{SUBJECTS[subject].name}</b>
                <span className="text-[12.5px] text-muted">
                  {plural(notes.length, "class note")} · {plural(materials.length, "material")}
                </span>
              </span>
              <Icon d={icons.chevronDown} className="size-5 text-muted transition-transform group-open:rotate-180" />
            </summary>
            <div className="border-t border-line px-4 pb-2">
              {items.length === 0 && <p className="py-3 text-[13px] text-muted">No notes yet for this subject.</p>}
              {notes.map((note) => (
                <Link key={String(note._id)} href={`/notes/${note._id}`} className="flex items-center gap-3 border-b border-line py-3 last:border-b-0 hover:bg-canvas/60">
                  <FileIcon />
                  <span className="min-w-0 flex-1">
                    <b className="block truncate">{note.title}</b>
                    <span className="text-[12.5px] text-muted">
                      {relativeDay(note.uploadedAt, now)} · {note.teacherName}
                    </span>
                  </span>
                  {now.getTime() - note.uploadedAt.getTime() < 2 * DAY_MS && <Chip>New</Chip>}
                </Link>
              ))}
              {materials.map((m) => (
                <a key={String(m._id)} href={m.fileUrl} download={m.fileName} className="flex items-center gap-3 border-b border-line py-3 last:border-b-0 hover:bg-canvas/60">
                  <FileIcon image={!m.fileName.toLowerCase().endsWith(".pdf")} />
                  <span className="min-w-0 flex-1">
                    <b className="block truncate">{m.fileName}</b>
                    <span className="text-[12.5px] text-muted">Extra material from {m.teacherName}</span>
                  </span>
                  <Icon d={icons.download} className="size-5" />
                </a>
              ))}
            </div>
          </details>
        );
      })}
    </PageBody>
  );
}
