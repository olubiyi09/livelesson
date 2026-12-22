import { WHATSAPP_SUPPORT_URL } from "@/lib/site";
import type { Metadata } from "next";
import { AuthHeading, BackLink } from "@/components/auth/AuthParts";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = { title: "Can't log in? – LiveLesson" };

const tips = [
  {
    title: "Lost access to your Google account?",
    body: "Use your email instead. Enter the same email address on the log-in page and we will send you a code. Your classes and scores stay the same.",
  },
  {
    title: "The code has not arrived?",
    body: "Check your spam or promotions folder. Codes last 10 minutes. You can ask for a new one after a minute.",
  },
  {
    title: "No longer use that email?",
    body: "Message our support team on WhatsApp. We will check it is you and move your account to a new email.",
  },
];

export default function LoginHelpPage() {
  return (
    <>
      <BackLink href="/login" />
      <AuthHeading title="Can't log in?">
        There are no passwords to forget. You always log in with a fresh code.
      </AuthHeading>
      <div className="flex flex-col gap-3">
        {tips.map((tip) => (
          <Card key={tip.title} className="flex flex-col gap-1">
            <b>{tip.title}</b>
            <p className="text-muted">{tip.body}</p>
          </Card>
        ))}
      </div>
      <ButtonLink href="/login" className="min-h-14 w-full text-base">
        Get a code
      </ButtonLink>
      <ButtonLink href={WHATSAPP_SUPPORT_URL} variant="secondary" className="min-h-14 w-full text-base">
        WhatsApp support
      </ButtonLink>
    </>
  );
}
