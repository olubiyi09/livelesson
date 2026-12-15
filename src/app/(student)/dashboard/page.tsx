import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormSkeleton } from "@/components/auth/AuthParts";
import { IntroCarousel } from "@/components/student/IntroCarousel";
import { NextClassCard } from "@/components/student/NextClassCard";
import { PackageCard } from "@/components/student/PackageCard";
import { ExamChips, ListRow, NoteRow, Panel } from "@/components/student/parts";
import { GreetingHeader, PageBody } from "@/components/student/StudentHeader";
import { SubjectIcon } from "@/components/student/SubjectIcon";
import { ButtonLink } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Icon, icons } from "@/components/ui/Icon";
import type { SubscriptionDoc } from "@/lib/db/collections";
import { getStudent } from "@/lib/student/context";
import { countNotesBySubject, getAnnouncementsFor, getNotes, getUpcomingClasses, listPackages, termUsedPercent } from "@/lib/student/data";
import { SUBJECTS } from "@/lib/subjects";
import { DAY_MS, formatDate, formatTime, relativeDay, startOfDay } from "@/lib/time";

export const metadata: Metadata = { title: "Home – LessonLive" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-6"><FormSkeleton rows={4} /></div>}>
      <GreetingHeader />
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const { subscription, now } = await getStudent();
  const news = await getAnnouncementsFor(subscription, now);
  return (
    <PageBody>
      {news.map((a) => (
        <section key={String(a._id)} aria-label="Announcement" className="flex items-start gap-3 rounded-2xl border border-sky/30 bg-sky-soft p-4">
          <Icon d={icons.megaphone} className="mt-0.5 size-5 flex-none text-sky-ink" />
          <div>
            <h2 className="text-[15px] font-semibold">{a.title}</h2>
            <p className="text-[13.5px] whitespace-pre-line text-body-on-soft">{a.body}</p>
            <p className="mt-1 text-[12px] text-muted">{relativeDay(a.sentAt!, now)}</p>
          </div>
        </section>
      ))}
      {subscription ? <WithPackage sub={subscription} /> : <NoPackage />}
    </PageBody>
  );
}

function ConsentBanner() {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-brand-border bg-brand-soft p-4 text-[13.5px] text-body-on-soft">
      <Icon d={icons.info} className="mt-0.5 size-5 text-brand-dark" />
      <p>
        Under 18? A parent or guardian needs to confirm your account before you can pay.{" "}
        <Link href="/onboarding/guardian" className="font-semibold text-brand underline">
          Send them the link
        </Link>
      </p>
    </div>
  );
}

async function NoPackage() {
  const { consentGiven } = await getStudent();
  const packages = await listPackages();
  return (
    <>
      <IntroCarousel />
      {!consentGiven && <ConsentBanner />}
      <section id="packages" className="flex scroll-mt-4 flex-col gap-3">
        <div>
          <h2 className="text-[24px]">Choose a package</h2>
          <p className="text-[13.5px] text-muted">
            Each package lists the exams and subjects you get live classes for. Pay once for the term.
          </p>
        </div>
        {packages.length ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {packages.map((pkg) => (
              <PackageCard key={pkg._id} pkg={pkg} canPay={consentGiven} />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border border-line bg-white p-4 text-muted">
            Packages are on their way. Check back soon, or message us on WhatsApp.
          </p>
        )}
      </section>
      <div className="flex flex-col gap-1 rounded-2xl border border-line bg-white p-4">
        <b className="text-[14px]">How it works</b>
        <p className="text-[13px] text-muted">
          Subscribe, then your timetable appears here. 15 minutes before class a Join button opens your teacher&apos;s class link.
        </p>
      </div>
    </>
  );
}

async function WithPackage({ sub }: { sub: SubscriptionDoc }) {
  const { now } = await getStudent();
  const [upcoming, latestNotes, counts] = await Promise.all([
    getUpcomingClasses(sub, now, 4),
    getNotes(sub.subjects, { limit: 3 }),
    countNotesBySubject(sub.subjects),
  ]);
  const [next, ...rest] = upcoming;
  const endOfTomorrow = startOfDay(new Date(now.getTime() + 2 * DAY_MS));
  const later = rest.filter((cls) => cls.startsAt < endOfTomorrow);
  const used = termUsedPercent(sub, now);

  return (
    <>
      {next ? (
        <NextClassCard cls={next} now={now} exams={sub.exams} />
      ) : (
        <section className="rounded-3xl bg-forest p-6 text-white">
          <h2 className="text-[22px]">No classes scheduled yet</h2>
          <p className="text-forest-text">Your teachers are setting up the timetable. Classes for your package will show here.</p>
        </section>
      )}

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start">
        <div className="contents lg:flex lg:flex-col lg:gap-4">
          <Panel title="Later today and tomorrow" link={{ href: "/classes", label: "Full timetable" }} className="order-1 lg:order-none">
            {later.length ? (
              later.map((cls) => (
                <ListRow
                  key={String(cls._id)}
                  href={`/classes/${cls._id}`}
                  icon={<SubjectIcon subject={cls.subject} />}
                  title={SUBJECTS[cls.subject].name}
                  detail={`${cls.teacherName} · ${relativeDay(cls.startsAt, now)} ${formatTime(cls.startsAt)}`}
                  end={<ExamChips exams={cls.exams.filter((e) => sub.exams.includes(e)).slice(0, 1)} />}
                />
              ))
            ) : (
              <p className="pt-3 text-[13px] text-muted">No other classes today or tomorrow.</p>
            )}
          </Panel>
          <Panel title="Latest class notes" link={{ href: "/notes", label: "All notes" }} className="order-4 lg:order-none">
            {latestNotes.length ? (
              latestNotes.map((note) => <NoteRow key={String(note._id)} note={note} now={now} />)
            ) : (
              <p className="pt-3 text-[13px] text-muted">Notes appear here after your first class.</p>
            )}
          </Panel>
        </div>

        <div className="contents lg:flex lg:flex-col lg:gap-4">
          <section className="order-2 flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 lg:order-none">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[17px]">My package</h2>
              <Chip>Active</Chip>
            </div>
            <b>{sub.packageName}</b>
            <ul aria-label="Subjects" className="flex flex-wrap gap-2">
              {sub.subjects.map((s) => (
                <li key={s}>
                  <Chip tone="stone">{SUBJECTS[s].short}</Chip>
                </li>
              ))}
            </ul>
            <div className="h-2 overflow-hidden rounded-full bg-[#e9e5d8]" role="progressbar" aria-label="Term used" aria-valuenow={used} aria-valuemin={0} aria-valuemax={100}>
              <i className="block h-full rounded-full bg-brand" style={{ width: `${used}%` }} />
            </div>
            <p className="text-[12.5px] text-muted">
              Valid until {formatDate(sub.expiresAt!)} · {used}% of the term used
            </p>
          </section>

          <section className="order-3 flex flex-col gap-3 lg:order-none lg:rounded-2xl lg:border lg:border-line lg:bg-white lg:p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[17px]">My subjects</h2>
              <Link href="/notes" className="text-[13px] font-semibold text-brand underline">
                All notes
              </Link>
            </div>
            <ul className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:gap-0">
              {sub.subjects.map((s) => (
                <li key={s}>
                  <Link
                    href={`/notes#${s}`}
                    className="flex h-full flex-col gap-3 rounded-2xl border border-line bg-white p-4 hover:border-ink lg:flex-row lg:items-center lg:rounded-none lg:border-0 lg:border-b lg:px-0 lg:py-3 lg:hover:bg-canvas/60"
                  >
                    <span className="lg:hidden">
                      <SubjectIcon subject={s} />
                    </span>
                    <span>
                      <b className="block">{SUBJECTS[s].name}</b>
                      <span className="text-[12.5px] text-muted">{counts[s]?.notes ?? 0} notes</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="order-5 flex flex-col gap-2 rounded-2xl border border-line bg-white p-4 lg:order-none">
            <h2 className="text-[17px]">Practise past questions</h2>
            <p className="text-[13px] text-muted">Your package includes access to CatchUp Edu.</p>
            <ButtonLink href="/catchup" variant="secondary" className="mt-1 w-full">
              Open CatchUp Edu
            </ButtonLink>
          </section>
        </div>
      </div>
    </>
  );
}
