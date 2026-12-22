import type { ReactNode } from "react";
import { FinalCta } from "@/components/home/FinalCta";
import { Chip } from "@/components/ui/Chip";
import { MobileSignupBar } from "./MobileSignupBar";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

/** Header, content, sign-up call to action and footer, for the public pages. */
export function PublicPage({ ctaTitle, children }: { ctaTitle?: string; children: ReactNode }) {
  return (
    // Bottom padding on phones leaves room for the pinned sign-up bar.
    <div className="pb-[73px] md:pb-0">
      <SiteHeader />
      <main id="main">{children}</main>
      {ctaTitle && <FinalCta title={ctaTitle} />}
      <SiteFooter />
      <MobileSignupBar />
    </div>
  );
}

/** Yellow label, big heading and intro at the top of a public page. */
export function PageIntro({ label, title, children }: { label: string; title: string; children: ReactNode }) {
  return (
    <div className="flex max-w-[780px] flex-col gap-4">
      <Chip tone="yellow">{label}</Chip>
      <h1 className="text-[34px] leading-[1.08] sm:text-[44px] lg:text-[50px]">{title}</h1>
      <p className="text-base text-muted sm:text-lg">{children}</p>
    </div>
  );
}
