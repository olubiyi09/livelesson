import { WHATSAPP_SUPPORT_URL } from "@/lib/site";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip, type Tone } from "@/components/ui/Chip";
import { CheckItem } from "@/components/ui/Icon";

const steps: { step: string; tone: Tone; title: string; points: string[] }[] = [
  {
    step: "Step 1",
    tone: "blue",
    title: "Before class",
    points: [
      "A reminder by email before class starts",
      "One tap on Join now from your Classes page",
      "Use your phone or a computer. You do not need to be a tech expert",
      "Your timetable always shows your next class",
    ],
  },
  {
    step: "Step 2",
    tone: "yellow",
    title: "During class",
    points: [
      "A real teacher teaches live, step by step",
      "Ask out loud or type in the chat. If you are shy, typing is fine",
      "No question is too small. Teachers explain why an answer is right, not only the answer",
      "Network dropped or light went off? Rejoin with the same link",
    ],
  },
  {
    step: "Step 3",
    tone: "green",
    title: "After class",
    points: [
      "Your teacher uploads the class notes as a PDF, so a missed class is not lost",
      "Practise past questions on CatchUp Edu",
      "A reminder by email before every class",
      "Notes stay under each subject for revision",
    ],
  },
];

export function ClassExperience() {
  return (
    <section
      id="inside"
      aria-labelledby="inside-title"
      className="container-page pt-16 pb-10"
    >
      <div className="mb-2 flex flex-wrap items-end justify-between gap-4">
        <div className="flex max-w-[760px] flex-col gap-1.5">
          <span className="eyebrow">What a class feels like</span>
          <h2 id="inside-title" className="text-[28px] sm:text-[34px]">
            Relaxed, clear, and you are never left behind
          </h2>
        </div>
        <ButtonLink href="/signup">Sign up</ButtonLink>
      </div>
      <p className="mb-6 max-w-[760px] text-base text-muted sm:text-[17px]">
        In a crowded classroom it can be hard to ask a question. Here you can
        ask freely, learn at a steady pace, and catch up if something goes
        wrong.
      </p>

      <div className="grid gap-4 md:grid-cols-3">
        {steps.map((s) => (
          <Card key={s.title} className="flex flex-col gap-3.5 p-6">
            <Chip tone={s.tone}>{s.step}</Chip>
            <h3 className="text-[22px]">{s.title}</h3>
            <ul className="flex flex-col gap-2.5">
              {s.points.map((p) => (
                <CheckItem key={p}>{p}</CheckItem>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      <Card
        tone="green"
        className="mt-4 flex flex-wrap items-center justify-between gap-3 p-5"
      >
        <div className="flex flex-col gap-1">
          <b>Stuck, or not sure where to start?</b>
          <span className="text-body-on-soft">
            Message our support team on WhatsApp any time. You do not have to
            work it out alone.
          </span>
        </div>
        <ButtonLink href={WHATSAPP_SUPPORT_URL} variant="dark" size="sm">
          WhatsApp support
        </ButtonLink>
      </Card>

      <p className="source-note mt-3">
        Why these points: Nigerian students report erratic power, high data
        costs and weak networks in online classes (
        <a href="https://theconversation.com/nigerian-university-students-find-online-learning-painful-heres-why-143919">
          The Conversation
        </a>
        ), and overcrowded classrooms make individual attention hard (
        <a href="https://ulearngo.com/blog/ng/why-jamb-scores-declining-nigeria-education-crisis">
          ulearngo
        </a>
        ).
      </p>
    </section>
  );
}
