import { ButtonLink } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";

export function Parents() {
  return (
    <section id="parents" aria-labelledby="parents-title" className="border-y border-line bg-white">
      <div className="container-page flex max-w-[820px]! flex-col gap-4 py-14">
        <Chip>For parents and guardians</Chip>
        <h2 id="parents-title" className="text-[28px] leading-[1.15] sm:text-[34px]">
          Under 18? A parent or guardian confirms the account
        </h2>
        <p className="text-muted">
          Most exam candidates are under 18, and the Nigeria Data Protection Act
          2023 asks for a parent or guardian&apos;s consent before a child&apos;s
          data is processed. We build that into sign-up with a link and a code.
        </p>
        <ButtonLink href="/help#parent-consent" variant="secondary" className="self-start">
          See the parent consent step
        </ButtonLink>
      </div>
    </section>
  );
}
