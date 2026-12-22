import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";

const problems = [
  {
    problem: "Not enough teachers to go round",
    detail:
      "Many schools struggle to staff every subject with a qualified teacher, and big classes make it hard to ask anything.",
    fix: "A live teacher you can ask",
    fixDetail:
      "Ask out loud or type in the chat. Every class is taught by a teacher our team has approved.",
  },
  {
    problem: "Miss a class, miss the lesson",
    detail: "When you cannot attend, you often have nothing to revise from.",
    fix: "Notes after every class",
    fixDetail:
      "Your teacher uploads the class notes as a PDF to your dashboard, so a missed class is not lost.",
  },
  {
    problem: "English and Maths decide the result",
    detail:
      "In 2025, only 62.96% of WASSCE school candidates got five credits including English and Maths, down from 72.12% in 2024.",
    fix: "Live English and Maths classes in your package",
    fixDetail:
      "You also get access to CatchUp Edu to practise past questions between classes.",
    source: (
      <>
        Source: WAEC revised 2025 results, reported by{" "}
        <a href="https://www.thisdaylive.com/2025/08/09/waec-releases-corrected-results-with-62-96-in-english-maths/">
          ThisDay
        </a>{" "}
        and{" "}
        <a href="https://nairametrics.com/2025/08/08/waec-revises-2025-wassce-results-candidates-pass-rate-in-five-core-subjects-rises-to-62-96/">
          Nairametrics
        </a>
        . WAEC corrected an earlier scoring error before publishing this figure.
      </>
    ),
  },
];

export function WhyStudentsStruggle() {
  return (
    <section id="why" aria-labelledby="why-title" className="bg-forest text-white">
      <div className="container-page pt-14 pb-12">
        <div className="mb-7 flex flex-col gap-2">
          <span className="eyebrow text-forest-muted">Why students struggle</span>
          <h2 id="why-title" className="max-w-[760px] text-[28px] sm:text-[34px]">
            Three problems we built LiveLesson to fix
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {problems.map((p) => (
            <Card key={p.problem} className="flex flex-col gap-3.5 p-6 text-ink">
              <Chip tone="yellow">The problem</Chip>
              <h3 className="text-[22px] leading-[1.2]">{p.problem}</h3>
              <p className="text-muted">{p.detail}</p>
              <hr className="border-line" />
              <Chip>How LiveLesson helps</Chip>
              <p className="font-semibold">{p.fix}</p>
              <p className="text-muted">{p.fixDetail}</p>
              {p.source && <p className="source-note">{p.source}</p>}
            </Card>
          ))}
        </div>

        <div className="mt-7 flex flex-wrap gap-x-4 gap-y-3">
          <ButtonLink href="/login" variant="sun" className="min-h-[52px]!">
            Sign up
          </ButtonLink>
          <ButtonLink
            href="/exams"
            variant="outlineLight"
            className="min-h-[52px]!"
          >
            See the exams
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
