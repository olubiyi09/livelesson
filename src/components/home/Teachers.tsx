import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { publicTeachers, type Teacher } from "@/lib/teachers";

export function TeacherCard({ teacher: t, approved }: { teacher: Teacher; approved?: boolean }) {
  return (
    <Card className="flex flex-col gap-2.5">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={`grid size-14 flex-none place-items-center rounded-full text-sm font-bold ${t.tone}`}
        >
          {t.initials}
        </span>
        <div>
          <b>{t.name}</b>
          <div className="text-xs text-muted">{t.subjects}</div>
        </div>
      </div>
      <p className="text-[13px] text-muted">{t.bio}</p>
      {approved && <Chip className="self-start">Approved by admin</Chip>}
    </Card>
  );
}

export function Teachers() {
  const featured = publicTeachers().filter((t) => t.featured);
  // No real teacher profiles yet: leave the section out rather than show samples.
  if (!featured.length) return null;
  return (
    <section
      id="teachers"
      aria-labelledby="teachers-title"
      className="container-page pt-4 pb-12"
    >
      <div className="mb-5 flex flex-col gap-1.5">
        <span className="eyebrow">Your teachers</span>
        <h2 id="teachers-title" className="text-[28px] sm:text-[34px]">
          Live teaching from people who know the syllabus
        </h2>
        <p className="max-w-[720px] text-muted">
          Many students say their school lacks enough qualified teachers. Here
          every class is taught live by a teacher approved by our admin team.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {featured.map((t) => (
          <TeacherCard key={t.name} teacher={t} />
        ))}
      </div>
    </section>
  );
}
