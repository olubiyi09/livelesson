import type { Metadata } from "next";
import { PageIntro, PublicPage } from "@/components/site/PublicPage";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip, type Tone } from "@/components/ui/Chip";
import { CheckItem } from "@/components/ui/Icon";

export const metadata: Metadata = {
  title: "Exams – LessonLive",
  description: "Live classes for JAMB, WAEC, NECO and GCE. Sign up, choose a package, and join from your phone.",
};

const exams: { name: string; tag: string; tone: Tone; body: string; points: string[] }[] = [
  {
    name: "JAMB (UTME)",
    tag: "For university entry",
    tone: "blue",
    body: "Four subjects: Use of English plus three you choose.",
    points: [
      "Live classes in English and your three subjects",
      "Class notes as a PDF after every class",
      "Access to CatchUp Edu to practise past questions",
    ],
  },
  {
    name: "WAEC (WASSCE)",
    tag: "For the school certificate",
    tone: "yellow",
    body: "The main certificate exam for senior secondary students. English and Maths decide the result.",
    points: [
      "Live classes for each subject on the paper",
      "Access to CatchUp Edu to practise past questions",
      "Notes saved after every class",
    ],
  },
  {
    name: "NECO (SSCE)",
    tag: "School certificate",
    tone: "stone",
    body: "Taken by school and private candidates, with a similar syllabus to WAEC.",
    points: [
      "Live classes by subject",
      "Access to CatchUp Edu to practise past questions",
      "Notes saved after every class",
    ],
  },
  {
    name: "GCE (private candidates)",
    tag: "Not in school? Welcome",
    tone: "stone",
    body: "For private candidates who are re-sitting or finishing their certificate.",
    points: [
      "Live evening classes",
      "Access to CatchUp Edu to practise past questions",
      "Class notes as a PDF after every class",
    ],
  },
];

export default function ExamsPage() {
  return (
    <PublicPage ctaTitle="Learn live from a teacher this week">
      <section className="container-page flex flex-col gap-8 py-12 md:py-14">
        <PageIntro label="Exams" title="One platform for JAMB, WAEC, NECO and GCE">
          Sign up first. Then choose the package that covers your exam and the
          subjects you need. Classes for your package appear on your timetable.
        </PageIntro>

        <div className="grid gap-4 md:grid-cols-2">
          {exams.map((exam) => (
            <Card key={exam.name} className="flex flex-col gap-3 p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="text-[26px]">{exam.name}</h2>
                <Chip tone={exam.tone}>{exam.tag}</Chip>
              </div>
              <p className="text-muted">{exam.body}</p>
              <ul className="flex flex-col gap-2 text-[14px]">
                {exam.points.map((p) => (
                  <CheckItem key={p}>{p}</CheckItem>
                ))}
              </ul>
            </Card>
          ))}
        </div>

        <Card tone="green" className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div className="flex flex-col gap-1">
            <h2 className="text-xl">Sitting more than one exam?</h2>
            <p className="text-body-on-soft">
              Ask about a combined package, for example JAMB + WAEC, which can
              cost less than buying both.
            </p>
          </div>
          <ButtonLink href="/#pricing" variant="dark">
            See packages
          </ButtonLink>
        </Card>
      </section>
    </PublicPage>
  );
}
