import { ClassExperience } from "@/components/home/ClassExperience";
import { Faq } from "@/components/home/Faq";
import { FinalCta } from "@/components/home/FinalCta";
import { Hero } from "@/components/home/Hero";
import { HowToAttend } from "@/components/home/HowToAttend";
import { Parents } from "@/components/home/Parents";
import { Pricing } from "@/components/home/Pricing";
import { Teachers } from "@/components/home/Teachers";
import { WhyStudentsStruggle } from "@/components/home/WhyStudentsStruggle";
import { WhyUs } from "@/components/home/WhyUs";
import { AnnouncementBar } from "@/components/site/AnnouncementBar";
import { MobileSignupBar } from "@/components/site/MobileSignupBar";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";

export default function HomePage() {
  return (
    // Bottom padding on phones leaves room for the pinned sign-up bar.
    <div className="pb-[73px] md:pb-0">
      <AnnouncementBar />
      <SiteHeader />
      <main>
        <Hero />
        <WhyStudentsStruggle />
        <ClassExperience />
        <HowToAttend />
        <Teachers />
        <WhyUs />
        <Parents />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter sources />
      <MobileSignupBar watch="hero-signup" />
    </div>
  );
}
