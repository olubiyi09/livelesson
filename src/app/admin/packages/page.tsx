import type { Metadata } from "next";
import { Suspense } from "react";
import { ActiveSwitch } from "@/components/admin/ActiveSwitch";
import { PackageForm, type PackageFormValues } from "@/components/admin/PackageForm";
import { AdminBody, AdminHeader, Card, Skeleton } from "@/components/admin/parts";
import { ExamChips } from "@/components/student/parts";
import { ButtonLink } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { getAdmin } from "@/lib/admin/context";
import { getExamSubjects, listAllPackages, subscriberCounts } from "@/lib/admin/data";
import { periodValue } from "@/lib/admin/periods";
import { EXAMS } from "@/lib/exams";
import { formatNaira } from "@/lib/packages";
import { SUBJECTS } from "@/lib/subjects";

export const metadata: Metadata = { title: "Packages – LessonLive admin" };

export default function AdminPackagesPage({ searchParams }: PageProps<"/admin/packages">) {
  return (
    <>
      <AdminHeader title="Packages" intro="A package is what a student buys. It lists the exams and subjects they get classes for." />
      <Suspense fallback={<Skeleton />}>
        <Packages searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Packages({ searchParams }: Pick<PageProps<"/admin/packages">, "searchParams">) {
  const { now } = await getAdmin();
  const { edit, duplicate, saved } = await searchParams;
  const [packages, counts, examSubjects] = await Promise.all([listAllPackages(), subscriberCounts(now), getExamSubjects()]);

  const source = packages.find((p) => p._id === (typeof edit === "string" ? edit : duplicate));
  const mode = source ? (edit ? "edit" : "duplicate") : "new";
  const initial: PackageFormValues = source
    ? {
        id: source._id,
        name: mode === "duplicate" ? `${source.name} (copy)` : source.name,
        exams: source.exams,
        subjects: source.subjects,
        price: source.price ? String(source.price) : "",
        period: periodValue(source.durationDays),
        active: mode === "duplicate" ? false : source.active,
      }
    : { name: "", exams: [], subjects: [], price: "", period: "90", active: true };

  return (
    <AdminBody>
      <div className="grid gap-4 xl:grid-cols-[1fr_420px] xl:items-start">
        <div className="flex flex-col gap-3">
          {typeof saved === "string" && packages.some((p) => p._id === saved) && (
            <p role="status" className="rounded-2xl border border-brand-border bg-brand-soft p-4 text-[14px] text-body-on-soft">
              <b>{packages.find((p) => p._id === saved)!.name}</b> saved.
            </p>
          )}
          {packages.map((pkg) => {
            const n = counts.get(pkg._id) ?? 0;
            return (
              <Card key={pkg._id} className={`flex flex-col gap-3 ${source?._id === pkg._id && mode === "edit" ? "border-2 border-brand" : ""}`}>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-[17px]">{pkg.name}</h2>
                  <ActiveSwitch id={pkg._id} name={pkg.name} active={pkg.active} />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <ExamChips exams={pkg.exams} />
                </div>
                <ul aria-label="Subjects" className="flex flex-wrap gap-2">
                  {pkg.subjects.map((s) => (
                    <li key={s}>
                      <Chip tone="stone">{SUBJECTS[s].short}</Chip>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <b className="font-display text-[24px] font-semibold">{pkg.price ? formatNaira(pkg.price) : "No price yet"}</b>
                  <span className="text-[13px] text-muted">
                    Valid for {pkg.periodLabel} · {n} {n === 1 ? "subscriber" : "subscribers"}
                  </span>
                </div>
                <div className="flex gap-2">
                  <ButtonLink href={`/admin/packages?edit=${pkg._id}`} variant="secondary" size="sm" scroll={false} aria-label={`Edit ${pkg.name}`}>
                    Edit
                  </ButtonLink>
                  <ButtonLink href={`/admin/packages?duplicate=${pkg._id}`} variant="secondary" size="sm" scroll={false} aria-label={`Duplicate ${pkg.name}`}>
                    Duplicate
                  </ButtonLink>
                </div>
              </Card>
            );
          })}
          {!packages.length && <Card className="text-muted">No packages yet. Create the first one.</Card>}
        </div>
        <Card className="xl:sticky xl:top-4">
          <PackageForm
            key={`${mode}-${source?._id ?? "new"}`}
            initial={initial}
            mode={mode}
            examSubjects={Object.fromEntries(EXAMS.map((e) => [e, examSubjects[e].subjects])) as never}
          />
        </Card>
      </div>
    </AdminBody>
  );
}
