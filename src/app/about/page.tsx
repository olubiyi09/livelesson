import type { Metadata } from "next";
import { PageIntro, PublicPage } from "@/components/site/PublicPage";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { WHATSAPP_SUPPORT_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "About – LessonLive",
  description: "Live exam classes for JAMB, WAEC, NECO and GCE that fit a Nigerian student's phone and pocket.",
};

export default function AboutPage() {
  return (
    <PublicPage ctaTitle="See what a live class is like">
      <section className="container-page flex flex-col gap-10 py-12 md:py-14">
        <PageIntro
          label="About LessonLive"
          title="Live exam classes that fit a Nigerian student’s phone and pocket"
        >
          We help students preparing for JAMB, WAEC, NECO and GCE learn from a
          teacher in real time, see their timetable in one place, and keep their
          notes.
        </PageIntro>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-2 rounded-2xl bg-forest p-7 text-white">
            <h2 className="text-2xl">Live teaching</h2>
            <p className="text-forest-text">
              A real teacher teaches live, and you can ask questions in class.
              Class notes are uploaded as a PDF after each class.
            </p>
          </div>
          <Card tone="green" className="flex flex-col gap-2 p-7">
            <h2 className="text-2xl">Parents included</h2>
            <p className="text-body-on-soft">
              Most candidates are under 18, so a parent or guardian confirms the
              sign-up.
            </p>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <h2 className="text-[28px] sm:text-[32px]">Why we built it</h2>
          <Card className="flex flex-col gap-3 p-7">
            <p>
              Many students do not have enough qualified teachers in every
              subject, and big classes make it hard to ask questions. In 2025,
              only 62.96% of WASSCE candidates got five credits including English
              and Maths.
            </p>
            <p>
              LessonLive puts a live teacher, your timetable and your class notes
              in one place, at a data cost a student can manage.
            </p>
            <p className="source-note">
              Sources:{" "}
              <a href="https://nairametrics.com/2025/08/08/waec-revises-2025-wassce-results-candidates-pass-rate-in-five-core-subjects-rises-to-62-96/">
                Nairametrics
              </a>{" "}
              ·{" "}
              <a href="https://businessday.ng/technology/article/nigerians-spent-nearly-one-fifth-of-poverty-income-on-data-in-q1/">
                BusinessDay
              </a>
            </p>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <h2 className="text-[28px] sm:text-[32px]">Talk to us</h2>
          <Card className="flex flex-wrap items-center justify-between gap-4 p-6">
            <div className="flex flex-col gap-1">
              <b>Questions before you sign up?</b>
              <span className="text-muted">Message our team on WhatsApp, or read the FAQ.</span>
            </div>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href={WHATSAPP_SUPPORT_URL} variant="dark">
                WhatsApp support
              </ButtonLink>
              <ButtonLink href="/help" variant="secondary">
                Read the FAQ
              </ButtonLink>
            </div>
          </Card>
        </div>
      </section>
    </PublicPage>
  );
}
