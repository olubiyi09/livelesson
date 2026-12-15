import type { ComponentProps, ReactNode } from "react";

export const inputClasses =
  "min-h-12 w-full rounded-xl border-[1.5px] border-line-strong bg-white px-3.5 text-base font-medium text-ink placeholder:font-normal placeholder:text-muted/70 focus:border-brand focus:outline-none focus:ring-3 focus:ring-brand-soft aria-[invalid=true]:border-danger";

export function Field({
  id,
  label,
  optional,
  hint,
  error,
  children,
}: {
  id: string;
  label: ReactNode;
  optional?: boolean;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-semibold">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-[12.5px] font-medium text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-[12.5px] text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

/** Text input wired to its Field's hint or error for screen readers. */
export function TextInput({
  id,
  error,
  hasHint,
  className = "",
  ...props
}: ComponentProps<"input"> & { id: string; error?: string; hasHint?: boolean }) {
  return (
    <input
      id={id}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : hasHint ? `${id}-hint` : undefined}
      className={`${inputClasses} ${className}`}
      {...props}
    />
  );
}

export function Select({
  id,
  error,
  className = "",
  children,
  ...props
}: ComponentProps<"select"> & { id: string; error?: string }) {
  return (
    <div className="relative">
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${inputClasses} appearance-none pr-10 ${className}`}
        {...props}
      >
        {children}
      </select>
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2 fill-none stroke-muted stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
      >
        <path d="M6 9l6 6 6-6" />
      </svg>
    </div>
  );
}

/** The fixed "+234" box in front of Nigerian phone number inputs. */
export function PhonePrefix() {
  return (
    <span
      aria-hidden="true"
      className="flex min-h-12 w-[76px] flex-none items-center justify-center rounded-xl border-[1.5px] border-line-strong bg-white text-base font-semibold"
    >
      +234
    </span>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-3 text-[13px] font-medium text-[#9a1c12]"
    >
      {message}
    </p>
  );
}
