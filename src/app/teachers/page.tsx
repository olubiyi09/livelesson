import type { Metadata } from "next";
import { TeacherCard } from "@/components/home/Teachers";
import { PageIntro, PublicPage } from "@/components/site/PublicPage";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { WHATSAPP_SUPPORT_URL } from "@/lib/site";
import { publicTeachers, showingSampleTeachers } from "@/lib/teachers";

export const metadata: Metadata = {
  title: "Teachers – LiveLesson",
  description: "Every LiveLesson class is taught live by a teacher our admin team has approved.",
};

export default function TeachersPage() {
  const teachers = publicTeachers();
  return (
    <PublicPage ctaTitle="Learn live from a teacher this week">
      <section className="container-page flex flex-col gap-8 py-12 md:py-14">
        <PageIntro label="Your teachers" title="Live teaching from approved teachers">
          Many schools do not have enough qualified teachers for every subject.
          Every LiveLesson class is taught live by a teacher whose account our
          admin team has created and approved.
        </PageIntro>

        {teachers.length > 0 && (
          <div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {teachers.map((t) => (
                <TeacherCard key={t.name} teacher={t} approved />
              ))}
            </div>
            {showingSampleTeachers() && (
              <p className="source-note mt-3">
                Development only: sample profiles from the design. They are hidden on the live site until real
                teachers are added in src/lib/teachers.ts.
              </p>
            )}
          </div>
        )}

        <Card tone="green" className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div className="flex flex-col gap-1">
            <h2 className="text-xl">Want to teach on LiveLesson?</h2>
            <p className="text-body-on-soft">
              Teacher accounts are created and approved by our admin team.
              Message us on WhatsApp to apply.
            </p>
          </div>
          <ButtonLink href={WHATSAPP_SUPPORT_URL} variant="dark">
            Message us on WhatsApp
          </ButtonLink>
        </Card>
      </section>
    </PublicPage>
  );
}
