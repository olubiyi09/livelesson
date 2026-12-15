import { ButtonLink } from "@/components/ui/Button";
import { Chip, type Tone } from "@/components/ui/Chip";
import { Icon, icons } from "@/components/ui/Icon";
import type { ExamCode } from "@/lib/exams";
import { SAMPLE_PACKAGES, formatNaira } from "@/lib/packages";

const examTone: Record<ExamCode, Tone> = { JAMB: "blue", WAEC: "yellow", NECO: "green", GCE: "stone" };

const assurances = [
  { icon: icons.lock, text: "Secure payment with Paystack" },
  { icon: icons.card, text: "Card, bank transfer or USSD" },
  { icon: icons.bell, text: "Receipts and payment history" },
];

export function Pricing() {
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="container-page pt-14 pb-12">
      <h2 id="pricing-title" className="mb-2 text-[28px] sm:text-[34px]">
        Choose a package.
      </h2>
      <p className="mb-6 text-muted">
        Each package lists the exams and subjects it includes. Pay once for the
        term. Sign up first, then subscribe from your dashboard.
      </p>

      <div className="grid gap-4 md:grid-cols-3">
        {SAMPLE_PACKAGES.map((pkg) => (
          <div key={pkg.id} className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-[17px]">{pkg.name}</h3>
              <div className="flex flex-wrap justify-end gap-1.5">
                {pkg.exams.map((exam) => (
                  <Chip key={exam} tone={examTone[exam]}>
                    {exam}
                  </Chip>
                ))}
              </div>
            </div>
            <ul aria-label="Subjects" className="flex flex-wrap gap-2">
              {pkg.subjects.map((s) => (
                <li key={s}>
                  <Chip tone="stone">{s}</Chip>
                </li>
              ))}
            </ul>
            <div className="mt-auto">
              <b className="font-display text-4xl font-semibold">
                {pkg.price ? formatNaira(pkg.price) : "₦[PRICE]"}
              </b>
              <span className="text-muted"> for {pkg.period ?? "[PERIOD]"}</span>
            </div>
            <ButtonLink href="/signup" className="w-full">
              Sign up to subscribe
            </ButtonLink>
          </div>
        ))}
      </div>

      <p className="source-note mt-4">
        Package names, subjects and prices are examples. The admin creates the real ones.
      </p>
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2.5 text-[13px] text-muted">
        {assurances.map((a) => (
          <li key={a.text} className="flex items-center gap-2">
            <Icon d={a.icon} className="size-4" />
            {a.text}
          </li>
        ))}
      </ul>
    </section>
  );
}
