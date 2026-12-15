import Link from "next/link";
import { Chip } from "@/components/ui/Chip";
import { Icon, icons } from "@/components/ui/Icon";
import type { ClassDoc } from "@/lib/db/collections";
import type { ExamCode } from "@/lib/exams";
import { joinState } from "@/lib/student/data";
import { formatTimeRange, relativeDay, startsIn } from "@/lib/time";
import { classTitle } from "./parts";
import { JoinButton } from "./JoinButton";

/** Dark card for the next class, with the Join button. */
export function NextClassCard({
  cls,
  now,
  exams,
  heading = "h2",
}: {
  cls: ClassDoc;
  now: Date;
  /** The student's exams: only these are shown on the card. */
  exams: ExamCode[];
  heading?: "h1" | "h2";
}) {
  const state = joinState(cls, now);
  const Heading = heading;
  const live = now >= cls.startsAt;
  const status = live
    ? "Live now"
    : state === "not_yet"
      ? `${relativeDay(cls.startsAt, now)} · in ${startsIn(cls.startsAt, now)}`
      : `Starts in ${startsIn(cls.startsAt, now)}`;

  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-forest p-5 text-white sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <Chip tone="yellow">{status}</Chip>
        <div className="flex gap-1.5">
          {cls.exams.filter((e) => exams.includes(e)).map((exam) => (
            <span key={exam} className="inline-flex min-h-[26px] items-center rounded-full bg-forest-card px-2.5 text-xs font-semibold text-white">
              {exam}
            </span>
          ))}
        </div>
      </div>
      <div>
        <Heading className="text-[24px] leading-tight sm:text-[28px]">
          <Link href={`/classes/${cls._id}`} className="hover:underline">
            {classTitle(cls)}
          </Link>
        </Heading>
        <p className="text-forest-text">
          {cls.teacherName} · {formatTimeRange(cls.startsAt, cls.endsAt)}
        </p>
      </div>
      <p className="flex items-center gap-2 text-[13.5px] text-forest-text">
        <Icon d={icons.mic} className="size-4" />
        Opens your teacher&apos;s class link
      </p>
      <JoinButton cls={cls} state={state} size="lg" />
    </section>
  );
}
