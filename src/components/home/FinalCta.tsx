import { ButtonLink } from "@/components/ui/Button";

export function FinalCta({ title = "Your next class could be tonight." }: { title?: string }) {
  return (
    <section aria-labelledby="cta-title" className="bg-forest text-white">
      <div className="container-page flex flex-col items-center gap-4 py-14 text-center">
        <h2 id="cta-title" className="max-w-[720px] text-[30px] sm:text-[38px]">
          {title}
        </h2>
        <p className="max-w-[560px] text-base text-forest-text sm:text-[17px]">
          Sign up with Google or your email, subscribe, and join a live class.
        </p>
        <ButtonLink href="/login" variant="sun" size="lg" className="px-9!">
          Sign up
        </ButtonLink>
      </div>
    </section>
  );
}
