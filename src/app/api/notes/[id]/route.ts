import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser, isStaff, nextStepPath } from "@/lib/auth/users";
import { noteFileStream } from "@/lib/notes/files";
import { getActiveSubscription, getNote } from "@/lib/student/data";

/**
 * Sends an uploaded PDF of class notes. Only signed-in staff, and students
 * with an active subscription, get the file; everyone else gets 404, the same
 * as for a note that does not exist.
 */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/notes/[id]">) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return notFound();

  const staffOk = isStaff(user) && !user.mustChangePassword;
  const studentOk =
    !isStaff(user) && nextStepPath(user) === "/dashboard" && Boolean(await getActiveSubscription(user.id));
  if (!staffOk && !studentOk) return notFound();

  const note = await getNote(id);
  if (!note?.fileId) return notFound();

  return new Response(noteFileStream(note.fileId), {
    headers: {
      "Content-Type": "application/pdf",
      ...(note.size ? { "Content-Length": String(note.size) } : {}),
      // The name is cleaned on upload (letters, numbers, spaces, . ( ) - only).
      "Content-Disposition": `inline; filename="${note.fileName}"`,
      "Cache-Control": "private, max-age=300",
    },
  });
}

function notFound() {
  return NextResponse.json({ error: "Not found" }, { status: 404, headers: { "Cache-Control": "no-store" } });
}
