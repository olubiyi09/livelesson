import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/site/LegalPage";
import { WHATSAPP_SUPPORT_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms – LiveLesson",
  description: "The rules for using LiveLesson: accounts, the subscription, payments and classes.",
};

/*
 * Written from how the app works today. Before launch, add the operating
 * company's legal name, the refund rule (none is set yet), and have it
 * reviewed by a lawyer.
 */
export default function TermsPage() {
  return (
    <LegalPage
      label="Terms"
      title="Terms of use"
      updated="21 December 2026"
      intro="The rules for using LiveLesson. By creating an account you agree to them."
    >
      <section>
        <h2>Your account</h2>
        <ul>
          <li>Sign up with Google or your email address, and keep your sign-in to yourself.</li>
          <li>Give your real details, including your age.</li>
          <li>
            If you are under 18, a parent or guardian must confirm your account before you can pay or join classes.
          </li>
        </ul>
      </section>

      <section>
        <h2>The subscription</h2>
        <ul>
          <li>
            One subscription, the All-in-One package, covers live classes in every subject for JAMB, WAEC, NECO and GCE,
            the class notes, and access to CatchUp Edu.
          </li>
          <li>
            The price and how long it lasts are shown before you pay. It does not renew by itself: when it ends, you
            choose whether to pay again.
          </li>
          <li>If you pay again before it ends, the new period starts when the current one ends, so you lose no days.</li>
          <li>Payments go through Paystack by card, bank transfer or USSD. Your subscription starts once Paystack confirms the payment.</li>
        </ul>
      </section>

      <section>
        <h2>Classes and notes</h2>
        <ul>
          <li>
            Classes run on your teacher&apos;s meeting link. Times are on your timetable, which always shows the
            latest changes.
          </li>
          <li>Class notes are for your own study. Do not sell or publish them.</li>
          <li>Be respectful to teachers and other students. We can close the account of anyone who disrupts classes.</li>
        </ul>
      </section>

      <section>
        <h2>Your data</h2>
        <p>
          How we use your data is explained in our <Link href="/privacy">privacy policy</Link>.
        </p>
      </section>

      <section>
        <h2>Questions</h2>
        <p>
          Message us on <a href={WHATSAPP_SUPPORT_URL}>WhatsApp support</a>.
        </p>
      </section>
    </LegalPage>
  );
}
