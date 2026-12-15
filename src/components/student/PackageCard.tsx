import { Chip } from "@/components/ui/Chip";
import type { PackageDoc } from "@/lib/db/collections";
import { formatNaira } from "@/lib/packages";
import { SUBJECTS } from "@/lib/subjects";
import { ExamChips } from "./parts";
import { ButtonLink, buttonClasses } from "@/components/ui/Button";

/** A package the student can subscribe to. */
export function PackageCard({ pkg, canPay }: { pkg: PackageDoc; canPay: boolean }) {
  return (
    <div className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[17px]">{pkg.name}</h3>
        <div className="flex flex-wrap justify-end gap-1.5">
          <ExamChips exams={pkg.exams} />
        </div>
      </div>
      <ul aria-label="Subjects" className="flex flex-wrap gap-2">
        {pkg.subjects.map((s) => (
          <li key={s}>
            <Chip tone="stone">{SUBJECTS[s].short}</Chip>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex items-end justify-between gap-3">
        <div>
          <b className="font-display text-[26px] font-semibold">{pkg.price ? formatNaira(pkg.price) : "₦[PRICE]"}</b>
          <div className="text-xs text-muted">Valid for {pkg.periodLabel}</div>
        </div>
        {canPay && pkg.price ? (
          <ButtonLink href={`/packages/${pkg._id}/pay`} aria-label={`Subscribe to ${pkg.name}`}>
            Subscribe
          </ButtonLink>
        ) : (
          <span aria-disabled="true" className={buttonClasses({ className: "cursor-not-allowed opacity-60" })}>
            Subscribe
          </span>
        )}
      </div>
    </div>
  );
}
