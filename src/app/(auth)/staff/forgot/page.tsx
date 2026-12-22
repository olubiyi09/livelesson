import type { Metadata } from "next";
import { AuthHeading, BackLink } from "@/components/auth/AuthParts";
import { Notice } from "@/components/forms/Notice";
import { ButtonLink } from "@/components/ui/Button";
import { WHATSAPP_SUPPORT_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Forgot your password? – LiveLesson" };

export default function StaffForgotPage() {
  return (
    <>
      <BackLink href="/staff/login" />
      <AuthHeading title="Forgot your password?">
        Teacher and admin accounts are managed by our admin team. Message us and
        we will send you a new temporary password. You choose your own the next
        time you log in.
      </AuthHeading>
      <ButtonLink href={WHATSAPP_SUPPORT_URL} size="lg" className="w-full">
        Message us on WhatsApp
      </ButtonLink>
      <Notice tone="plain">
        For your safety, never share your password with anyone, including
        people who say they are from LiveLesson.
      </Notice>
    </>
  );
}
