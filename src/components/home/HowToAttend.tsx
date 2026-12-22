import { Card } from "@/components/ui/Card";
import { IconBox, icons } from "@/components/ui/Icon";

const steps = [
  {
    icon: icons.user,
    tone: "green",
    title: "1. Sign up",
    body: "Google or email, then a code. Under 18? A parent confirms with a link.",
  },
  {
    icon: icons.calendar,
    tone: "yellow",
    title: "2. Subscribe",
    body: "One subscription covers every exam and subject. Your timetable fills with your classes, with an email reminder before each one.",
  },
  {
    icon: icons.video,
    tone: "blue",
    title: "3. Tap Join now",
    body: "Your teacher's class link opens on your phone or computer. Ask your questions in class.",
  },
  {
    icon: icons.book,
    tone: "stone",
    title: "4. Keep the notes",
    body: "Your teacher uploads the class notes as a PDF under the subject.",
  },
] as const;

export function HowToAttend() {
  return (
    <section aria-labelledby="attend-title" className="container-page pt-6 pb-10">
      <h2 id="attend-title" className="mb-2 text-[28px] sm:text-[34px]">
        How you attend a class
      </h2>
      <p className="mb-6 text-muted">A phone or computer and data are enough.</p>

      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s) => (
          <li key={s.title}>
            <Card className="flex h-full flex-col gap-2">
              <IconBox d={s.icon} tone={s.tone} />
              <h3 className="text-[17px]">{s.title}</h3>
              <p className="text-muted">{s.body}</p>
            </Card>
          </li>
        ))}
      </ol>

    </section>
  );
}
