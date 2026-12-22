import Link from "next/link";
import { Logo } from "./Logo";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/exams", label: "Exams" },
  { href: "/teachers", label: "Teachers" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/help", label: "Help" },
];

export function SiteHeader() {
  return (
    <header className="site-header sticky top-0 z-10">
      <div className="container-page flex min-h-18 items-center justify-between gap-4 py-2.5">
        <Logo />

        <nav aria-label="Main" className="hidden items-center gap-6 lg:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex min-h-11 items-center font-semibold text-ink hover:text-brand"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/login"
            className="hidden min-h-11 items-center rounded-xl border-[1.5px] border-line-strong bg-white px-3.5 text-sm font-semibold text-ink hover:border-ink sm:inline-flex"
          >
            Log in
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center rounded-xl bg-brand px-3.5 text-sm font-semibold text-white hover:bg-brand-dark"
          >
            Sign up
          </Link>

          {/* Mobile menu: <details> works without JavaScript, which keeps the page light. */}
          <details className="group relative lg:hidden">
            <summary
              aria-label="Open menu"
              className="grid size-11 cursor-pointer list-none place-items-center rounded-xl border border-line bg-white [&::-webkit-details-marker]:hidden"
            >
              <svg
                viewBox="0 0 24 24"
                className="size-5 fill-none stroke-current stroke-2 [stroke-linecap:round]"
                aria-hidden="true"
              >
                <path
                  className="group-open:hidden"
                  d="M4 7h16M4 12h16M4 17h16"
                />
                <path className="hidden group-open:block" d="M6 6l12 12M18 6L6 18" />
              </svg>
            </summary>
            <nav
              aria-label="Main"
              className="absolute right-0 mt-2 flex w-56 flex-col rounded-2xl border border-line bg-white p-2 shadow-lg"
            >
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="flex min-h-11 items-center rounded-lg px-3 font-semibold text-ink hover:bg-canvas"
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/login"
                className="flex min-h-11 items-center rounded-lg px-3 font-semibold text-ink hover:bg-canvas sm:hidden"
              >
                Log in
              </Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
