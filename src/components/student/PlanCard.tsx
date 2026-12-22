import { ButtonLink, buttonClasses } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import type { PackageDoc } from "@/lib/db/collections";
import { EXAMS } from "@/lib/exams";
import { formatNaira } from "@/lib/packages";
import { SUBJECTS, type SubjectId } from "@/lib/subjects";
import { ExamChips } from "./parts";

/** Subject chips shown before "+N more". */
const SHOWN_SUBJECTS = 8;

/** The All-in-One package: every exam and every subject, one payment. */
export function PlanCard({
  plan,
  subjects,
  canPay,
  className = "",
}: {
  plan: PackageDoc;
  subjects: SubjectId[];
  canPay: boolean;
  className?: string;
}) {
  const buyable = canPay && plan.active && Boolean(plan.price);
  const extra = subjects.length - SHOWN_SUBJECTS;
  return (
    <div className={`flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-4 sm:p-5 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="text-[19px]">{plan.name} package</h3>
        <div className="flex flex-wrap gap-1.5">
          <ExamChips exams={[...EXAMS]} />
        </div>
      </div>
      <ul aria-label="Subjects included" className="flex flex-wrap gap-2">
        {subjects.slice(0, SHOWN_SUBJECTS).map((s) => (
          <li key={s}>
            <Chip tone="stone">{SUBJECTS[s].short}</Chip>
          </li>
        ))}
        {extra > 0 && (
          <li>
            <Chip tone="stone">+{extra} more</Chip>
          </li>
        )}
      </ul>
      <p className="text-[13.5px] text-muted">
        Live classes in every subject for JAMB, WAEC, NECO and GCE, notes after every class, and CatchUp Edu for past questions.
      </p>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-3">
        <div>
          <b className="font-display text-[28px] font-semibold">{plan.price ? formatNaira(plan.price) : "Price coming soon"}</b>
          <div className="text-xs text-muted">Valid for {plan.periodLabel}</div>
        </div>
        {buyable ? (
          <ButtonLink href="/subscribe/pay">Subscribe</ButtonLink>
        ) : (
          <span aria-disabled="true" className={buttonClasses({ className: "cursor-not-allowed opacity-60" })}>
            Subscribe
          </span>
        )}
      </div>
      {!plan.active && <p className="text-[12.5px] text-muted">Subscriptions are paused at the moment. Check back soon.</p>}
    </div>
  );
}
