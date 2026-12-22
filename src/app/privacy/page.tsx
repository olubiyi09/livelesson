import type { Metadata } from "next";
import { LegalPage } from "@/components/site/LegalPage";
import { WHATSAPP_SUPPORT_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy – LiveLesson",
  description: "What LiveLesson collects, why, who it is shared with, and how to ask for a copy or deletion.",
};

/*
 * Written from what the app actually stores (see src/lib/db/collections.ts and
 * Better Auth's user, session and account records). Before launch, add the
 * operating company's legal name and address, a contact email, and how long
 * data is kept after an account closes, and have it reviewed against the
 * Nigeria Data Protection Act 2023. Update it whenever the app collects
 * something new.
 */
export default function PrivacyPage() {
  return (
    <LegalPage
      label="Privacy"
      title="Privacy policy"
      updated="21 December 2026"
      intro="What we collect when you use LiveLesson, why we need it, who else sees it, and what you can ask us to do with it."
    >
      <section>
        <h2>What we collect</h2>
        <ul>
          <li>
            <b>Your account:</b> your email address, and your name and profile picture if you sign in with Google.
          </li>
          <li>
            <b>Your profile:</b> your name, age, class or level, state, and, if you give them, your school and phone or
            WhatsApp number.
          </li>
          <li>
            <b>A parent or guardian, for students under 18:</b> their phone number, and when they gave consent, with the
            internet address and browser they used, as a record of that consent.
          </li>
          <li>
            <b>Payments:</b> what you bought, the amount, the date, how you paid, and for cards only the last 4 digits and
            the card type. Paystack handles your card number, expiry date and CVV; we never see or store them.
          </li>
          <li>
            <b>Classes:</b> which classes you joined and when, and your email reminder settings.
          </li>
          <li>
            <b>Security:</b> your internet address for a short time, to limit repeated log-in attempts and stop abuse.
          </li>
        </ul>
      </section>

      <section>
        <h2>Why we use it</h2>
        <ul>
          <li>To create your account and sign you in.</li>
          <li>To show your timetable, class links and class notes, and to email you class reminders and receipts.</li>
          <li>To take payments and keep a record of what you paid for.</li>
          <li>To get a parent or guardian&apos;s consent before a student under 18 can pay or join classes, as the Nigeria Data Protection Act 2023 requires.</li>
          <li>To answer you when you contact support.</li>
        </ul>
        <p className="mt-3">We do not sell your data, and we do not show adverts.</p>
      </section>

      <section>
        <h2>Who else sees it</h2>
        <p>Only the services we need to run LiveLesson, and only for that purpose:</p>
        <ul className="mt-2">
          <li><b>Google</b>, if you choose to sign in with Google.</li>
          <li><b>Paystack</b>, which processes payments.</li>
          <li><b>Resend</b>, which delivers our emails.</li>
          <li><b>MongoDB Atlas</b>, where our database is stored.</li>
          <li>Our text message provider, which delivers the parent consent link.</li>
          <li>Your teacher&apos;s meeting service (for example Google Meet) when you open a class link.</li>
        </ul>
        <p className="mt-3">
          CatchUp Edu is a separate website with its own privacy policy. We only link to it.
        </p>
      </section>

      <section>
        <h2>Cookies</h2>
        <p>
          We use one cookie to keep you signed in, and one that remembers your email for 15 minutes while you enter a
          sign-in code. We do not use advertising or tracking cookies.
        </p>
      </section>

      <section>
        <h2>Your rights</h2>
        <p>
          You can ask for a copy of your data, ask us to correct it, or ask us to delete your account. A parent or
          guardian can ask us to withdraw consent for a student under 18; the student then cannot pay or join classes.
          For any of these, message us on <a href={WHATSAPP_SUPPORT_URL}>WhatsApp support</a> and we will reply.
        </p>
        <p className="mt-3">
          If you are not happy with how we handled your data, you can complain to the Nigeria Data Protection Commission.
        </p>
      </section>
    </LegalPage>
  );
}
