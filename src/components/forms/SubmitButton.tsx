"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { buttonClasses } from "@/components/ui/Button";

export function SubmitButton({
  children,
  pendingLabel,
  variant = "primary",
  disabled,
  name,
  value,
  compact = false,
}: {
  children: ReactNode;
  pendingLabel?: string;
  variant?: "primary" | "secondary" | "sun";
  disabled?: boolean;
  name?: string;
  value?: string;
  /** A normal-sized button instead of a full-width form button. */
  compact?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending || disabled}
      aria-disabled={pending || disabled}
      className={buttonClasses({
        variant,
        className: `${compact ? "" : "min-h-14 w-full text-base"} disabled:cursor-not-allowed disabled:opacity-60`,
      })}
    >
      {pending ? (pendingLabel ?? "Please wait…") : children}
    </button>
  );
}
