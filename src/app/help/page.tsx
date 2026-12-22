import type { Metadata } from "next";
import Link from "next/link";
import { PublicPage } from "@/components/site/PublicPage";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { WHATSAPP_SUPPORT_URL, hasWhatsAppNumber } from "@/lib/site";

export const metadata: Metadata = {
  title: "Help and FAQ – LiveLesson",
  description: "How to join a live class, find your notes, pay, and why a parent confirms sign-up.",
};

const chatIcon = "M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z";
const chevron = "M6 9l6 6 6-6";

const questions = [
  {
    id: "join",
    q: "How do I join a live class?",
    a: "Open Classes and tap Join now. The button appears 15 minutes before the class starts, once your teacher has shared the link. You need an active subscription. We also email you the link.",
  },
  {
    id: "notes",
    q: "Where are my class notes?",
    a: "Open Classes and choose the subject. Your teacher uploads the notes as a PDF after each class, and they stay under the subject for revision.",
  },
  {
    id: "pay",
    q: "How do I pay with USSD or transfer?",
    a: "When you subscribe, Paystack shows the ways to pay. Choose Bank transfer or USSD and follow the steps. A parent can also pay from their own phone.",
  },
  {
    id: "subscription-ends",
    q: "What happens when my subscription ends?",
    a: "We email you before it ends so you can renew. After it ends, you cannot join new classes until you subscribe again.",
  },
  {
    id: "parent-consent",
    q: "Why does a parent need to confirm?",
    a: "The Nigeria Data Protection Act 2023 asks for a parent or guardian's consent before we process the data of anyone under 18. After you sign up, we text them a link and a code. Once they confirm, you can pay and join classes.",
  },
];

export default function HelpPage() {
  return (
    <PublicPage>
      <section className="container-page flex max-w-[680px]! flex-col gap-6 py-10 md:py-14">
        <h1 className="text-[34px] sm:text-[44px]">Help</h1>

        <Card id="whatsapp" tone="green" className="flex scroll-mt-24 flex-col gap-4 p-5">
          <div className="flex items-start gap-3">
            <span className="grid size-10 flex-none place-items-center text-brand-dark">
              <Icon d={chatIcon} className="size-5" />
            </span>
            <div>
              <h2 className="text-lg">Need a person?</h2>
              <p className="text-[13.5px] text-body-on-soft">
                Message us on WhatsApp for payment or class problems.
              </p>
            </div>
          </div>
          {hasWhatsAppNumber ? (
            <ButtonLink href={WHATSAPP_SUPPORT_URL} className="w-full">
              Chat on WhatsApp
            </ButtonLink>
          ) : (
            <p className="rounded-xl bg-white px-4 py-3 text-center text-[13px] text-muted">
              Our WhatsApp support number is coming soon.
            </p>
          )}
        </Card>

        <div className="flex flex-col gap-3">
          <h2 className="eyebrow">Common questions</h2>
          <div className="overflow-hidden rounded-2xl border border-line bg-white">
            {questions.map((item, i) => (
              <details
                key={item.id}
                id={item.id}
                open={i === 0}
                className="group scroll-mt-24 border-b border-line last:border-b-0"
              >
                <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <Icon d={chevron} className="size-4 flex-none transition-transform group-open:rotate-180" />
                </summary>
                <p className="px-4 pb-4 text-[14px] text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h2 className="eyebrow">Legal</h2>
          <div className="overflow-hidden rounded-2xl border border-line bg-white">
            {[
              { href: "/privacy", label: "Privacy policy" },
              { href: "/terms", label: "Terms of use" },
            ].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="flex min-h-[52px] items-center justify-between border-b border-line px-4 font-semibold last:border-b-0 hover:bg-canvas"
              >
                {l.label}
                <Icon d="M9 6l6 6-6 6" className="size-4" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </PublicPage>
  );
}
