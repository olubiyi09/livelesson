"use client";

import { useActionState, useEffect, useState } from "react";
import type { FormState } from "./form-state";

/**
 * "Resend code in 0:42", then a "Resend code" button once the wait is over.
 */
export function ResendCode({
  action,
  initialSeconds,
  label = "Resend code",
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  initialSeconds: number;
  label?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [seconds, setSeconds] = useState(initialSeconds);
  const [lastNotice, setLastNotice] = useState(state);

  // A successful resend starts the wait again.
  if (state !== lastNotice) {
    setLastNotice(state);
    if (state.notice) setSeconds(60);
  }

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <div className="flex flex-col gap-1">
      {seconds > 0 ? (
        <span className="inline-flex min-h-11 items-center text-[13px] text-muted" aria-live="off">
          {label} in {time}
        </span>
      ) : (
        <form action={formAction}>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex min-h-11 items-center text-[13px] font-semibold text-brand hover:underline disabled:opacity-60"
          >
            {pending ? "Sending…" : label}
          </button>
        </form>
      )}
      <p aria-live="polite" className="text-[12.5px]">
        {state.notice && <span className="text-brand-dark">{state.notice}</span>}
        {state.error && <span className="text-danger">{state.error}</span>}
      </p>
    </div>
  );
}
