import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink, FormSkeleton } from "@/components/auth/AuthParts";
import { FileIcon, ListRow } from "@/components/student/parts";
import { PdfPreview } from "@/components/student/PdfPreview";
import { PageBody, PageHeader } from "@/components/student/StudentHeader";
import { buttonClasses } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Icon, icons } from "@/components/ui/Icon";
import { getStudent } from "@/lib/student/context";
import { getMaterialsFor, getNote } from "@/lib/student/data";
import { SUBJECTS } from "@/lib/subjects";
import { relativeDay } from "@/lib/time";

export const metadata: Metadata = { title: "Class notes – LiveLesson" };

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
  if (!note || !subscription) notFound();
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
        <div className="hidden lg:block">
          <a href={note.fileUrl} download={note.fileName} className={buttonClasses()}>
            <Icon d={icons.download} className="size-5" />
            Download {isPdf ? "PDF" : "file"}
          </a>
        </div>
      </PageHeader>
      <PageBody>
        <div className={`items-center justify-between gap-3 ${isPdf ? "hidden lg:flex" : "flex"}`}>
          <Chip>
            {isPdf ? "PDF" : "File"}
            {note.pages ? ` · ${note.pages} pages` : ""}
          </Chip>
          <a href={note.fileUrl} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand underline">
            Open full screen
            <Icon d={icons.external} className="size-4" />
          </a>
        </div>
        {isPdf && (
          // Phones: the phone's own PDF viewer, which works offline once downloaded.
          <section aria-label="Class notes" className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 lg:hidden">
            <div className="flex items-center gap-3">
              <FileIcon />
              <div className="min-w-0">
                <div className="truncate font-semibold">{note.fileName}</div>
                <div className="text-[13px] text-muted">PDF{note.pages ? ` · ${note.pages} pages` : ""}</div>
              </div>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <a href={note.fileUrl} target="_blank" rel="noopener" className={buttonClasses({ size: "lg" })}>
                <Icon d={icons.external} className="size-5" />
                Open notes
              </a>
              <a href={note.fileUrl} download={note.fileName} className={buttonClasses({ variant: "secondary", size: "lg" })}>
                <Icon d={icons.download} className="size-5" />
                Download PDF
              </a>
            </div>
          </section>
        )}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
          {isPdf ? (
            <PdfPreview src={note.fileUrl} title={`${note.title} notes`} />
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
        {!isPdf && (
          <a href={note.fileUrl} download={note.fileName} className={buttonClasses({ size: "lg", className: "w-full lg:hidden" })}>
            <Icon d={icons.download} className="size-5" />
            Download file
          </a>
        )}
      </PageBody>
    </>
  );
}
