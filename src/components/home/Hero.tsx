import Image from "next/image";
import heroImage from "../../../public/images/hero-student.png";
import { ButtonLink } from "@/components/ui/Button";

const trustPoints = [
  "Works on low-cost Android phones",
  "Pay by card, transfer or USSD",
  "Class notes after every class",
];

export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="container-page grid items-center gap-10 py-10 md:py-14 lg:grid-cols-2 lg:gap-12"
    >
      <div className="flex flex-col gap-[22px]">
        <span className="inline-flex h-auto min-h-[26px] items-center self-start rounded-full bg-sun-soft px-2.5 py-1 text-xs font-semibold text-sun-ink">
          Online live classes · JAMB · WAEC · NECO · GCE
        </span>

        <h1
          id="hero-title"
          className="text-[34px] leading-[1.08] sm:text-[44px] lg:text-[54px] lg:leading-[1.04]"
        >
          Pass JAMB, WAEC and NECO with live classes you can join from your
          phone
        </h1>

        <p className="text-base leading-normal text-muted sm:text-lg">
          Learn live with a teacher, see your timetable in one place, and get
          the notes from every class. Writing this year or next, start when you
          are ready. Create your account, then choose a package.
        </p>

        <div className="flex flex-col items-start gap-2.5">
          <ButtonLink id="hero-signup" href="/signup" size="lg" className="w-full sm:w-auto">
            Sign up
          </ButtonLink>
          <p className="text-[13px] text-muted">
            Sign up with Google or your email. Pay by card, transfer or USSD.
          </p>
        </div>

        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[13px]">
          {trustPoints.map((point) => (
            <li key={point} className="flex items-center gap-2">
              <svg
                viewBox="0 0 24 24"
                className="size-4 flex-none fill-none stroke-brand stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
                aria-hidden="true"
              >
                <path d="M5 12l5 5 9-10" />
              </svg>
              {point}
            </li>
          ))}
        </ul>
      </div>

      <Image
        src={heroImage}
        alt="A smiling student in a green school uniform and headphones takes a live maths class on her laptop, with the teacher shown in a video window beside her"
        sizes="(min-width: 1200px) 560px, (min-width: 1024px) 50vw, 100vw"
        placeholder="blur"
        preload
        className="h-auto w-full rounded-[28px] shadow-[0_20px_50px_-24px_rgba(14,42,32,0.35)]"
      />
    </section>
  );
}
