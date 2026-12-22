import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/users";
import { sessionsSince } from "@/lib/classes";
import { collections } from "@/lib/db/collections";
import { MAX_NOTE_BYTES, MAX_NOTE_LABEL, deleteNoteFile, looksLikePdf, pdfPageCount, safePdfName, storeNoteFile } from "@/lib/notes/files";
import { HOUR_MS, hitRateLimit, waitText } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/request";
import { getTeacherClass } from "@/lib/teacher/data";

/**
 * A teacher uploads the PDF of a class's notes. This is a Route Handler, not
 * a Server Action, so the size limit can stay small (1 MB) for every other
 * form: here the session is checked before the body is read, and reading
 * stops once it passes MAX_NOTE_BYTES.
 */

/** Room for the form's other fields and multipart boundaries. */
const MAX_BODY = MAX_NOTE_BYTES + 64 * 1024;
/** How far back a teacher can add notes for a meeting. */
const NOTES_WINDOW_DAYS = 21;

type Reply = { error: string; field?: "session" | "title" | "file" } | { notice: string };

const reply = (body: Reply, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: NextRequest) {
  // Same check Server Actions do: the request must come from this site.
  if (!isSameOrigin(request)) return reply({ error: "Refresh the page and try again." }, 403);

  const user = await getCurrentUser();
  if (!user || user.role !== "teacher" || user.mustChangePassword) {
    return reply({ error: "Log in again to upload notes." }, 401);
  }

  const limit = await hitRateLimit(`note-upload:${user.id}`, 30, HOUR_MS);
  if (!limit.ok) return reply({ error: `Too many uploads. Try again in ${waitText(limit.retryInSeconds)}.` }, 429);

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY) return reply({ error: `The PDF must be ${MAX_NOTE_LABEL} or smaller.`, field: "file" }, 413);

  const body = await readCapped(request, MAX_BODY);
  if (!body) return reply({ error: `The PDF must be ${MAX_NOTE_LABEL} or smaller.`, field: "file" }, 413);

  let form: FormData;
  try {
    form = await new Response(new Blob([new Uint8Array(body)]), { headers: { "content-type": request.headers.get("content-type") ?? "" } }).formData();
  } catch {
    return reply({ error: "The upload did not arrive in one piece. Try again." }, 400);
  }

  // "<class id>:<meeting start in ms>", one of the options the page offered.
  const [classId, startMs] = String(form.get("session") ?? "").split(":");
  const title = String(form.get("title") ?? "").trim().replace(/\s+/g, " ");
  const kind = form.get("kind") === "material" ? "material" : "note";
  const file = form.get("file");

  const cls = await getTeacherClass(user.id, classId ?? "");
  const now = new Date();
  const session = cls
    ? sessionsSince([cls], now, NOTES_WINDOW_DAYS).find((s) => String(s.startsAt.getTime()) === startMs)
    : undefined;
  if (!cls || !session) return reply({ error: "Choose one of your classes from the list.", field: "session" }, 400);
  if (title.length < 2 || title.length > 100) return reply({ error: "Give the notes a title (up to 100 characters).", field: "title" }, 400);
  if (!(file instanceof File) || file.size === 0) return reply({ error: "Choose the PDF to upload.", field: "file" }, 400);
  if (file.size > MAX_NOTE_BYTES) return reply({ error: `The PDF must be ${MAX_NOTE_LABEL} or smaller.`, field: "file" }, 413);

  const bytes = Buffer.from(await file.arrayBuffer());
  if (!looksLikePdf(bytes)) return reply({ error: "That file is not a PDF. Save the notes as PDF and try again.", field: "file" }, 400);

  const fileName = safePdfName(file.name);
  const fileId = await storeNoteFile(bytes, fileName);
  const noteId = new ObjectId();
  const { notes } = await collections();
  try {
    await notes.insertOne({
      _id: noteId,
      subject: cls.subject,
      classId: cls._id,
      title,
      teacherName: user.name,
      teacherId: user.id,
      kind,
      fileName,
      fileUrl: `/api/notes/${noteId}`,
      fileId,
      size: bytes.length,
      pages: pdfPageCount(bytes),
      sessionStartsAt: session.startsAt,
      uploadedAt: now,
    });
  } catch (error) {
    // Do not keep a file that no note points to.
    await deleteNoteFile(fileId);
    throw error;
  }

  revalidatePath("/staff/notes");
  revalidatePath("/staff");
  return reply({ notice: `Uploaded "${title}". Students can open it now under ${kind === "note" ? "Class notes" : "extra materials"}.` });
}

/** The request body, or null once it is larger than `max` bytes. */
async function readCapped(request: NextRequest, max: number): Promise<Buffer | null> {
  if (!request.body) return Buffer.alloc(0);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}
