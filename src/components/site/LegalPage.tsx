import type { ReactNode } from "react";
import { PageIntro, PublicPage } from "./PublicPage";

/**
 * Layout for the privacy policy and terms: one readable column, sections with
 * their own headings, and the date the text last changed.
 */
export function LegalPage({
  label,
  title,
  intro,
  updated,
  children,
}: {
  label: string;
  title: string;
  intro: ReactNode;
  /** e.g. "21 December 2026" */
  updated: string;
  children: ReactNode;
}) {
  return (
    <PublicPage>
      <section className="container-page flex flex-col gap-8 py-12 md:py-14">
        <PageIntro label={label} title={title}>
          {intro}
        </PageIntro>
        <p className="text-[13px] text-muted">Last updated {updated}</p>
        <div className="flex max-w-[68ch] flex-col gap-8 text-[15px] leading-relaxed [&_a]:text-brand [&_a]:underline [&_h2]:mb-2 [&_h2]:text-[22px] [&_li]:ml-5 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">
          {children}
        </div>
      </section>
    </PublicPage>
  );
}
