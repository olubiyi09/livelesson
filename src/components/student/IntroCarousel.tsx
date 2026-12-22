"use client";

import { useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { Icon, icons } from "@/components/ui/Icon";

const slides = [
  {
    tag: "Live teaching",
    title: "Learn live from a teacher and ask questions",
    body: "Join the class from your phone or computer, and ask your questions in class.",
  },
  {
    tag: "Class notes",
    title: "Notes after every class",
    body: "Your teacher uploads the notes as a PDF, so a missed class is not lost.",
  },
  {
    tag: "CatchUp Edu",
    title: "Practise past questions between classes",
    body: "Your subscription includes access to CatchUp Edu.",
  },
];

/** The dark welcome banner for students without a subscription. */
export function IntroCarousel() {
  const [index, setIndex] = useState(0);
  const slide = slides[index];
  const go = (step: number) => setIndex((i) => (i + step + slides.length) % slides.length);

  return (
    <section aria-roledescription="carousel" aria-label="What you get" className="rounded-3xl bg-forest p-5 text-white sm:p-7">
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex min-h-[26px] items-center rounded-full bg-sun-soft px-2.5 text-xs font-semibold text-sun-ink">
          {slide.tag}
        </span>
        <div className="flex gap-2">
          <button type="button" onClick={() => go(-1)} aria-label="Previous" className="grid size-11 place-items-center rounded-xl bg-white text-ink">
            <Icon d={icons.chevronLeft} className="size-5" />
          </button>
          <button type="button" onClick={() => go(1)} aria-label="Next" className="grid size-11 place-items-center rounded-xl bg-white text-ink">
            <Icon d={icons.chevronRight} className="size-5" />
          </button>
        </div>
      </div>
      <div aria-live="polite" className="mt-3 flex flex-col gap-2">
        <h2 className="text-[24px] leading-tight sm:text-[28px]">{slide.title}</h2>
        <p className="text-forest-text">{slide.body}</p>
      </div>
      <div className="mt-4 flex gap-2" aria-hidden="true">
        {slides.map((s, i) => (
          <span key={s.tag} className={`h-2 w-7 rounded-full ${i === index ? "bg-sun-soft" : "bg-white/80"}`} />
        ))}
      </div>
      <a href="#subscribe" className={buttonClasses({ variant: "sun", className: "mt-5" })}>
        Subscribe
      </a>
    </section>
  );
}
