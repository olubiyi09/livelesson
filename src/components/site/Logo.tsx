import Link from "next/link";

export function Logo({ tone = "dark" }: { tone?: "dark" | "light" }) {
  return (
    <Link
      href="/"
      className={`flex items-center gap-2.5 whitespace-nowrap font-display text-lg font-bold tracking-[-0.01em] ${
        tone === "light" ? "text-white" : "text-ink"
      }`}
    >
      <span className="grid size-8 place-items-center rounded-[9px] bg-brand text-white">
        <svg
          viewBox="0 0 24 24"
          className="size-[18px] fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
          aria-hidden="true"
        >
          <path d="M4 20l4-1 11-11-3-3L5 16z" />
        </svg>
      </span>
      LiveLesson
    </Link>
  );
}
