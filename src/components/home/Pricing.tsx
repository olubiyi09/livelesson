import { ButtonLink } from "@/components/ui/Button";
import { Chip, type Tone } from "@/components/ui/Chip";
import { Icon, icons } from "@/components/ui/Icon";
import { EXAMS, type ExamCode } from "@/lib/exams";
import { formatNaira } from "@/lib/packages";
import { getPublicPlan } from "@/lib/plan";
import { SUBJECTS } from "@/lib/subjects";

const examTone: Record<ExamCode, Tone> = { JAMB: "blue", WAEC: "yellow", NECO: "green", GCE: "stone" };

const assurances = [
  { icon: icons.lock, text: "Secure payment with Paystack" },
  { icon: icons.card, text: "Card, bank transfer or USSD" },
  { icon: icons.bell, text: "Receipts and payment history" },
];

/** Subject chips shown before "+N more". */
const SHOWN_SUBJECTS = 10;

export async function Pricing() {
  const plan = await getPublicPlan();
  const extra = plan.subjects.length - SHOWN_SUBJECTS;
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="container-page pt-14 pb-12">
      <h2 id="pricing-title" className="mb-2 text-[28px] sm:text-[34px]">
        One package. Every exam.
      </h2>
      <p className="mb-6 text-muted">
        One subscription covers JAMB, WAEC, NECO and GCE, in every subject. Pay
        once for the term. Sign up first, then subscribe from your dashboard.
      </p>

      <div className="flex max-w-[720px] flex-col gap-4 rounded-2xl border border-line bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h3 className="text-[20px]">{plan.name} package</h3>
          <div className="flex flex-wrap gap-1.5">
            {EXAMS.map((exam) => (
              <Chip key={exam} tone={examTone[exam]}>
                {exam}
              </Chip>
            ))}
          </div>
        </div>
        <ul aria-label="Subjects included" className="flex flex-wrap gap-2">
          {plan.subjects.slice(0, SHOWN_SUBJECTS).map((s) => (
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
        <div>
          <b className="font-display text-4xl font-semibold">{plan.price ? formatNaira(plan.price) : "₦[PRICE]"}</b>
          <span className="text-muted"> for {plan.price ? plan.periodLabel : "[PERIOD]"}</span>
        </div>
        <ButtonLink href="/login" className="w-full sm:w-auto sm:self-start">
          Sign up to subscribe
        </ButtonLink>
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2.5 text-[13px] text-muted">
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
