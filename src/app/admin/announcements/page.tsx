import type { Metadata } from "next";
import { Suspense } from "react";
import { deleteDraftAction, sendDraftAction } from "@/app/admin/actions";
import { AnnouncementForm } from "@/components/admin/AnnouncementForm";
import { AdminBody, AdminHeader, Card, Skeleton, StatusChip } from "@/components/admin/parts";
import { getAdmin } from "@/lib/admin/context";
import { listAnnouncements, recipientCounts } from "@/lib/admin/data";
import type { AnnouncementDoc } from "@/lib/db/collections";
import { isEmailConfigured } from "@/lib/email/send";
import { formatShortDate } from "@/lib/time";

export const metadata: Metadata = { title: "Announcements – LiveLesson admin" };

export default function AnnouncementsPage() {
  return (
    <>
      <AdminHeader title="Announcements" />
      <Suspense fallback={<Skeleton />}>
        <Announcements />
      </Suspense>
    </>
  );
}

function describe(a: AnnouncementDoc) {
  const who = a.audience.length === 2 ? "Students and teachers" : a.audience[0] === "teachers" ? "Teachers" : "Students";
  const how = [a.inApp && "In-app", a.email && "email"].filter(Boolean).join(" and ");
  return `${who}${a.subscribersOnly || a.exam ? " (subscribers)" : ""} · ${how.charAt(0).toUpperCase()}${how.slice(1)}`;
}

async function Announcements() {
  const { now } = await getAdmin();
  const [counts, list] = await Promise.all([recipientCounts(now), listAnnouncements()]);
  const drafts = list.filter((a) => a.status === "draft");
  const sent = list.filter((a) => a.status === "sent");

  return (
    <AdminBody>
      <AnnouncementForm counts={counts} emailReady={isEmailConfigured()} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="border-b border-line pb-3 text-[17px]">Sent</h2>
          {sent.length ? (
            sent.map((a) => (
              <div key={String(a._id)} className="border-b border-line py-3 last:border-b-0">
                <b className="block text-[14px]">{a.title}</b>
                <span className="text-[12.5px] text-muted">
                  {formatShortDate(a.sentAt!)} · {describe(a)}
                  {a.email ? ` · ${a.emailCount ?? 0} emails` : ""}
                </span>
              </div>
            ))
          ) : (
            <p className="pt-3 text-[13px] text-muted">Nothing sent yet.</p>
          )}
        </Card>
        <Card>
          <h2 className="border-b border-line pb-3 text-[17px]">Drafts</h2>
          {drafts.length ? (
            drafts.map((a) => (
              <div key={String(a._id)} className="flex items-center gap-3 border-b border-line py-3 last:border-b-0">
                <div className="min-w-0 flex-1">
                  <b className="block text-[14px]">{a.title}</b>
                  <span className="text-[12.5px] text-muted">
                    Saved {formatShortDate(a.createdAt)} · {a.audience.length ? describe(a) : "No audience chosen"}
                  </span>
                </div>
                <StatusChip tone="yellow">Draft</StatusChip>
                <form action={deleteDraftAction}>
                  <input type="hidden" name="id" value={String(a._id)} />
                  <button type="submit" className="min-h-11 px-2 text-[13px] font-semibold text-muted underline">Delete</button>
                </form>
                <form action={sendDraftAction}>
                  <input type="hidden" name="id" value={String(a._id)} />
                  <button type="submit" disabled={!a.audience.length || (!a.inApp && !a.email)} className="min-h-11 px-2 text-[13px] font-semibold text-brand underline disabled:opacity-50">
                    Send
                  </button>
                </form>
              </div>
            ))
          ) : (
            <p className="pt-3 text-[13px] text-muted">No drafts.</p>
          )}
        </Card>
      </div>
    </AdminBody>
  );
}
