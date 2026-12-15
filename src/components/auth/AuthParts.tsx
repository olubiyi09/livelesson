import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/site/Logo";
import { Icon } from "@/components/ui/Icon";

/** Logo above the form on phones; on wide screens it sits in the side panel. */
export function MobileLogo() {
  return (
    <div className="min-[860px]:hidden">
      <Logo />
    </div>
  );
}

export function BackLink({ href, label = "Back" }: { href: string; label?: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="grid size-11 flex-none place-items-center rounded-xl border border-line bg-white text-ink hover:border-ink"
    >
      <Icon d="M19 12H5M11 6l-6 6 6 6" />
    </Link>
  );
}

export function StepProgress({
  step,
  total,
  backHref,
}: {
  step: number;
  total: number;
  backHref?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      {backHref && <BackLink href={backHref} />}
      <div className="flex-1">
        <div className="text-xs font-semibold text-muted">
          Step {step} of {total}
        </div>
        <div
          role="progressbar"
          aria-label="Sign-up progress"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={step}
          className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#e9e5d8]"
        >
          <i
            className="block h-full rounded-full bg-brand"
            style={{ width: `${(step / total) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-[28px] min-[860px]:text-[32px]">{title}</h1>
      {children && <p className="text-muted">{children}</p>}
    </div>
  );
}

export function FormSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div className="flex animate-pulse flex-col gap-4" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-14 rounded-xl bg-line/70" />
      ))}
    </div>
  );
}
