import { WHATSAPP_SUPPORT_URL } from "@/lib/site";
import Link from "next/link";
import { Logo } from "./Logo";

const links = [
  { href: "/exams", label: "Exams" },
  { href: "/about", label: "About" },
  { href: "/help", label: "FAQ" },
  { href: "/privacy", label: "Privacy policy" },
  { href: "/terms", label: "Terms" },
  { href: WHATSAPP_SUPPORT_URL, label: "WhatsApp support" },
];

/** `sources` adds the figures note used on the landing page. */
export function SiteFooter({ sources = false }: { sources?: boolean }) {
  return (
    <footer className="border-t border-line bg-white">
      <div className="container-page py-7">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <Logo />
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-6 gap-y-1 text-[13px]">
              {links.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-11 items-center text-brand hover:underline"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        {sources && (
          <p className="source-note mt-4 max-w-[900px]">
            Figures: 2025 WASSCE revised results (
            <a href="https://nairametrics.com/2025/08/08/waec-revises-2025-wassce-results-candidates-pass-rate-in-five-core-subjects-rises-to-62-96/">
              Nairametrics
            </a>
            ). Parent consent follows the Nigeria Data Protection Act 2023.
          </p>
        )}
      </div>
    </footer>
  );
}
