import type { ReactNode } from "react";

export type Tone = "green" | "yellow" | "blue" | "stone" | "white";

const tones: Record<Tone, string> = {
  green: "bg-brand-soft text-brand-dark",
  yellow: "bg-sun-soft text-sun-ink",
  blue: "bg-sky-soft text-sky-ink",
  stone: "bg-stone-soft text-stone-ink",
  white: "bg-white text-brand-dark",
};

export function Chip({
  tone = "green",
  className = "",
  children,
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex min-h-[26px] items-center gap-1.5 self-start rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
