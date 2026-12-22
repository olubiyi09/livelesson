import "server-only";
import { Readable } from "node:stream";
import { GridFSBucket, type ObjectId } from "mongodb";
import { getDb } from "@/lib/db/mongo";

/**
 * PDFs of class notes, kept in MongoDB (GridFS bucket "note_files"), so no
 * separate file store is needed. They are never public: /api/notes/<id>
 * checks who is asking before sending one.
 */

/** Largest PDF a teacher can upload. */
export const MAX_NOTE_BYTES = 10 * 1024 * 1024;
export const MAX_NOTE_LABEL = "10 MB";

function bucket() {
  return new GridFSBucket(getDb(), { bucketName: "note_files" });
}

/** True when the bytes are a PDF (they start with "%PDF-"), whatever the file name says. */
export function looksLikePdf(bytes: Uint8Array) {
  return bytes.length > 5 && Buffer.from(bytes.subarray(0, 5)).toString("latin1") === "%PDF-";
}

/**
 * Number of pages, when it can be read without a PDF library: the /Count of
 * the page tree, or else the number of page objects. Undefined for PDFs that
 * keep these in compressed streams.
 */
export function pdfPageCount(bytes: Uint8Array): number | undefined {
  const text = Buffer.from(bytes).toString("latin1");
  let count = 0;
  for (const dict of text.match(/<<[^<>]*\/Type\s*\/Pages\b[^<>]*>>/g) ?? []) {
    const n = Number(/\/Count\s+(\d+)/.exec(dict)?.[1] ?? 0);
    if (n > count) count = n;
  }
  if (!count) count = (text.match(/\/Type\s*\/Page(?![a-zA-Z])/g) ?? []).length;
  return count > 0 && count < 5000 ? count : undefined;
}

/** "Week 3 notes.pdf" from whatever name the browser sent: no folders or odd characters. */
export function safePdfName(name: string) {
  const base = name.split(/[\\/]/).pop() ?? "";
  const cleaned = base
    .replace(/\.pdf$/i, "")
    .replace(/[^\w .()-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  return `${cleaned || "notes"}.pdf`;
}

export async function storeNoteFile(bytes: Buffer, fileName: string): Promise<ObjectId> {
  const upload = bucket().openUploadStream(fileName, { metadata: { contentType: "application/pdf" } });
  await new Promise<void>((resolve, reject) => {
    upload.once("finish", () => resolve());
    upload.once("error", reject);
    upload.end(bytes);
  });
  return upload.id;
}

/** The file as a web stream, for a Response body. */
export function noteFileStream(id: ObjectId) {
  return Readable.toWeb(bucket().openDownloadStream(id)) as ReadableStream<Uint8Array>;
}

export async function deleteNoteFile(id: ObjectId) {
  try {
    await bucket().delete(id);
  } catch (error) {
    // Already gone: nothing to do.
    if (!/FileNotFound|File not found/i.test((error as Error).message)) throw error;
  }
}
