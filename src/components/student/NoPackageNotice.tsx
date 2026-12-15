import { ButtonLink } from "@/components/ui/Button";

/** Shown on pages that need a package. */
export function NoPackageNotice({ what }: { what: string }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border border-line bg-white p-5">
      <h2 className="text-[20px]">Choose a package to see {what}</h2>
      <p className="text-muted">Once you pay for a package, the classes and notes for its subjects appear here.</p>
      <ButtonLink href="/packages">See packages</ButtonLink>
    </div>
  );
}
