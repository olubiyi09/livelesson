import type { ComponentProps } from "react";

type CardTone = "white" | "green";

const tones: Record<CardTone, string> = {
  white: "border-line bg-white",
  green: "border-brand-border bg-brand-soft",
};

export function Card({
  tone = "white",
  className = "",
  ...props
}: ComponentProps<"div"> & { tone?: CardTone }) {
  return (
    <div
      {...props}
      className={`rounded-2xl border p-4 ${tones[tone]} ${className}`}
    />
  );
}
