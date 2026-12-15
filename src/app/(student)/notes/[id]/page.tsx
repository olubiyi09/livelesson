import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink, FormSkeleton } from "@/components/auth/AuthParts";
import { FileIcon, ListRow } from "@/components/student/parts";
import { PageBody, PageHeader } from "@/components/student/StudentHeader";
import { buttonClasses } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Icon, icons } from "@/components/ui/Icon";
import { getStudent } from "@/lib/student/context";
import { getMaterialsFor, getNote } from "@/lib/student/data";
import { SUBJECTS } from "@/lib/subjects";
import { relativeDay } from "@/lib/time";

export const metadata: Metadata = { title: "Class notes – LessonLive" };

export default function NotePage({ params }: PageProps<"/notes/[id]">) {
  return (
    <Suspense fallback={<div className="p-6"><FormSkeleton rows={4} /></div>}>
      <NoteViewer params={params} />
    </Suspense>
  );
}

async function NoteViewer({ params }: Pick<PageProps<"/notes/[id]">, "params">) {
  const { id } = await params;
  const { subscription, now } = await getStudent();
  const note = await getNote(id);
  if (!note || !subscription || !subscription.subjects.includes(note.subject)) notFound();
  const materials = (await getMaterialsFor(note)).filter((m) => String(m._id) !== String(note._id));
  const isPdf = note.fileName.toLowerCase().endsWith(".pdf");

  return (
    <>
      <PageHeader>
        <div className="flex min-w-0 items-center gap-3">
          <BackLink href={`/notes#${note.subject}`} label="Back to notes" />
          <div className="min-w-0">
            <h1 className="truncate text-[18px]">{note.title}</h1>
            <p className="truncate text-[12.5px] text-muted">
              {SUBJECTS[note.subject].name} · {relativeDay(note.uploadedAt, now)} · {note.teacherName}
            </p>
          </div>
        </div>
        <a href={note.fileUrl} download={note.fileName} className={buttonClasses({ className: "hidden lg:inline-flex" })}>
          <Icon d={icons.download} className="size-5" />
          Download {isPdf ? "PDF" : "file"}
        </a>
      </PageHeader>
      <PageBody>
        <div className="flex items-center justify-between gap-3">
          <Chip>
            {isPdf ? "PDF" : "File"}
            {note.pages ? ` · ${note.pages} pages` : ""}
          </Chip>
          <a href={note.fileUrl} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand underline">
            Open full screen
            <Icon d={icons.external} className="size-4" />
          </a>
        </div>
        <div className="grid gap-4 lg:grid-cols-[1fr_300px] lg:items-start">
          {isPdf ? (
            <iframe
              src={`${note.fileUrl}#view=FitH`}
              title={`${note.title} notes`}
              className="h-[70vh] min-h-[420px] w-full rounded-2xl border border-line bg-white"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={note.fileUrl} alt={note.title} className="w-full rounded-2xl border border-line bg-white" />
          )}
          {materials.length > 0 && (
            <section aria-label="Extra materials" className="rounded-2xl border border-line bg-white px-4 py-1">
              {materials.map((m) => (
                <ListRow
                  key={String(m._id)}
                  icon={<FileIcon image={!m.fileName.toLowerCase().endsWith(".pdf")} />}
                  title={m.fileName}
                  detail="Extra material"
                  end={
                    <a href={m.fileUrl} download={m.fileName} aria-label={`Download ${m.fileName}`} className="grid size-10 place-items-center rounded-lg hover:bg-canvas">
                      <Icon d={icons.download} className="size-5" />
                    </a>
                  }
                />
              ))}
            </section>
          )}
        </div>
        <a href={note.fileUrl} download={note.fileName} className={buttonClasses({ size: "lg", className: "w-full lg:hidden" })}>
          <Icon d={icons.download} className="size-5" />
          Download {isPdf ? "PDF" : "file"}
        </a>
      </PageBody>
    </>
  );
}
