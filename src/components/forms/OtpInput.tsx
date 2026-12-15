"use client";

import { useState } from "react";

const LENGTH = 6;

/**
 * 6-digit code entry. One real input (so paste, SMS/email autofill and
 * backspace all just work) drawn as six boxes.
 */
export function OtpInput({
  name = "code",
  label,
  autoFocus,
  autoSubmit,
  invalid,
  describedBy,
}: {
  name?: string;
  label: string;
  autoFocus?: boolean;
  /** Submit the form as soon as all six digits are in. */
  autoSubmit?: boolean;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);

  return (
    <div className="relative">
      <input
        name={name}
        value={value}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "").slice(0, LENGTH);
          setValue(digits);
          if (autoSubmit && digits.length === LENGTH) {
            e.currentTarget.form?.requestSubmit();
          }
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        maxLength={LENGTH}
        required
        autoFocus={autoFocus}
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className="absolute inset-0 z-10 h-full w-full cursor-text text-base opacity-0"
      />
      <div aria-hidden="true" className="flex gap-2 sm:gap-2.5">
        {Array.from({ length: LENGTH }, (_, i) => {
          const active =
            focused && (i === value.length || (value.length === LENGTH && i === LENGTH - 1));
          return (
            <div
              key={i}
              className={`grid h-[58px] flex-1 place-items-center rounded-xl border-[1.5px] bg-white font-display text-2xl font-semibold ${
                active
                  ? "border-brand ring-3 ring-brand-soft"
                  : invalid
                    ? "border-danger"
                    : "border-line-strong"
              }`}
            >
              {value[i] ?? ""}
            </div>
          );
        })}
      </div>
    </div>
  );
}
