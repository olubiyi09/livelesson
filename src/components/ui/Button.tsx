import Link from "next/link";
import type { ComponentProps } from "react";

type Variant = "primary" | "secondary" | "dark" | "sun" | "outlineLight";
type Size = "sm" | "md" | "lg";

const base =
  // Keyboard focus comes from the global :focus-visible rule in globals.css (yellow on dark backgrounds).
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors";

const variants: Record<Variant, string> = {
  primary: "bg-brand text-white hover:bg-brand-dark",
  secondary:
    "border-[1.5px] border-line-strong bg-white text-ink hover:border-ink",
  dark: "bg-ink text-white hover:bg-black",
  sun: "bg-sun text-ink hover:bg-[#e0a311]",
  // Outline button for dark backgrounds.
  outlineLight:
    "border-[1.5px] border-forest-muted bg-transparent text-white hover:border-white",
};

const sizes: Record<Size, string> = {
  sm: "min-h-11 px-3.5 text-sm",
  md: "min-h-12 px-5 text-[15px]",
  lg: "min-h-[58px] px-8 text-[17px]",
};

export function buttonClasses({
  variant = "primary",
  size = "md",
  className = "",
}: { variant?: Variant; size?: Size; className?: string } = {}) {
  return `${base} ${variants[variant]} ${sizes[size]} ${className}`;
}

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: Variant;
  size?: Size;
};

export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: ButtonLinkProps) {
  return (
    <Link {...props} className={buttonClasses({ variant, size, className })} />
  );
}
