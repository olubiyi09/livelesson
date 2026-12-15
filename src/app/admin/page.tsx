import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminBody, AdminHeader, Card, Skeleton, StatTile, StatusChip, TabLinks } from "@/components/admin/parts";
import { WeeklyChart } from "@/components/admin/WeeklyChart";
import { buttonClasses } from "@/components/ui/Button";
import { Icon, icons } from "@/components/ui/Icon";
import { getAdmin } from "@/lib/admin/context";
import { listTeachers, overviewStats } from "@/lib/admin/data";
import { formatNaira } from "@/lib/packages";
import { SUBJECTS } from "@/lib/subjects";
import { formatShortDate } from "@/lib/time";

export const metadata: Metadata = { title: "Overview – LessonLive admin" };

const RANGES = [7, 30, 90] as const;

export default function OverviewPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Overview searchParams={searchParams} />
    </Suspense>
  );
}

async function Overview({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  const { now } = await getAdmin();
  const { days: daysParam } = await searchParams;
  const days = RANGES.find((d) => String(d) === daysParam) ?? 30;
  const [stats, teachers] = await Promise.all([overviewStats(now, days), listTeachers()]);
  const notLoggedIn = teachers.filter((t) => t.invited);
  const change = stats.signups - stats.prevSignups;
  const topMax = Math.max(1, ...stats.topSubjects.map((s) => s.n));
  const linkShare = stats.classesThisWeek ? Math.round((stats.classesWithLink / stats.classesThisWeek) * 100) : 0;

  return (
    <>
      <AdminHeader title="Overview">
        <TabLinks
          label="Period"
          tabs={RANGES.map((d) => ({ href: d === 30 ? "/admin" : `/admin?days=${d}`, label: `${d} days`, active: d === days }))}
        />
      </AdminHeader>
      <AdminBody>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile label="New sign-ups" value={stats.signups}>
            <StatusChip tone={change > 0 ? "green" : change < 0 ? "yellow" : "stone"}>
              {change > 0 ? `Up ${change}` : change < 0 ? `Down ${-change}` : "Same"} on the {days} days before
            </StatusChip>
          </StatTile>
          <StatTile label="Revenue" value={formatNaira(stats.revenue)}>
            <span className="text-[12.5px] text-muted">Last {days} days</span>
          </StatTile>
          <StatTile label="Active subscribers" value={stats.activeSubscribers}>
            <span className="text-[12.5px] text-muted">Right now</span>
          </StatTile>
          <StatTile label="Classes this week" value={stats.classesThisWeek}>
            <span className="text-[12.5px] text-muted">
              {stats.classesThisWeek ? `${linkShare}% have a class link` : "None published yet"}
            </span>
          </StatTile>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <WeeklyChart
            weeks={stats.weeks.map((w, i) => ({
              label: `W${i + 1}`,
              range: `Week of ${formatShortDate(w.start)}`,
              signups: w.signups,
              revenue: w.revenue,
            }))}
          />
          <Card className="flex flex-col">
            <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
              <h2 className="text-[17px]">Most popular subjects</h2>
              <span className="text-[12.5px] text-muted">By active subscribers</span>
            </div>
            {stats.topSubjects.length ? (
              <ul>
                {stats.topSubjects.map((s) => (
                  <li key={s._id} className="flex items-center gap-4 border-b border-line py-3 last:border-b-0">
                    <b className="flex-1 text-[14px]">{SUBJECTS[s._id]?.name ?? s._id}</b>
                    <span className="w-8 text-right text-[13px] text-muted">{s.n}</span>
                    <span className="h-2 w-40 overflow-hidden rounded-full bg-[#e9e5d8]" aria-hidden="true">
                      <i className="block h-full rounded-full bg-brand" style={{ width: `${(s.n / topMax) * 100}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="pt-3 text-[13px] text-muted">No active subscribers yet.</p>
            )}
          </Card>
        </div>

        {notLoggedIn.length > 0 && (
          <Card className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <span aria-hidden="true" className="grid size-11 flex-none place-items-center rounded-xl bg-sun-soft text-sun-ink">
              <Icon d={icons.clock} className="size-5" />
            </span>
            <div className="flex-1">
              <b className="text-[15px]">
                {notLoggedIn.length} {notLoggedIn.length === 1 ? "teacher has" : "teachers have"} not logged in yet
              </b>
              <p className="text-[13px] text-muted">Resend their invites so timetables are ready for next week.</p>
            </div>
            <Link href="/admin/teachers" className={buttonClasses({ variant: "secondary", size: "sm" })}>
              Resend invites
            </Link>
          </Card>
        )}
      </AdminBody>
    </>
  );
}
