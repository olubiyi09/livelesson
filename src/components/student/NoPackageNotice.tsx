import { ButtonLink } from "@/components/ui/Button";

/** Shown on pages that need an active subscription. */
export function NoPackageNotice({ what }: { what: string }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border border-line bg-white p-5">
      <h2 className="text-[20px]">Subscribe to see {what}</h2>
      <p className="text-muted">
        One All-in-One subscription covers every exam and subject. Once you pay, every class and class note appears here.
      </p>
      <ButtonLink href="/subscribe">Subscribe</ButtonLink>
    </div>
  );
}
