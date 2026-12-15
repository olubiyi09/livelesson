"use client";

import { useActionState, useState } from "react";
import { payAction } from "@/app/(student)/actions";
import { FormError } from "@/components/forms/Field";
import { initialFormState } from "@/components/forms/form-state";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { Icon, icons } from "@/components/ui/Icon";

const methods = [
  {
    value: "card",
    label: "Card",
    body: "Paystack's secure page opens for your card number, expiry date and CVV. We never see or store your card details.",
  },
  {
    value: "bank_transfer",
    label: "Transfer",
    body: "We show a one-time account number. Your package starts when we receive it.",
  },
  {
    value: "ussd",
    label: "USSD",
    body: "Choose your bank, then dial the code on your phone. No data needed.",
  },
] as const;

type Method = (typeof methods)[number]["value"];

/** "Pay with" tabs and the Pay button. Paystack collects the payment details. */
export function PayForm({ packageId, priceLabel, disabled }: { packageId: string; priceLabel: string; disabled?: boolean }) {
  const [state, formAction] = useActionState(payAction, initialFormState);
  const [method, setMethod] = useState<Method>("card");
  const others = methods.filter((m) => m.value !== method);
  const chosen = methods.find((m) => m.value === method)!;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="packageId" value={packageId} />
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-xs font-semibold tracking-[0.08em] text-muted uppercase">Pay with</legend>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-stone-soft p-1">
          {methods.map((m) => (
            <label
              key={m.value}
              className="grid min-h-11 cursor-pointer place-items-center rounded-lg text-[14px] font-semibold text-muted has-checked:bg-white has-checked:text-ink has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-sky"
            >
              <input
                type="radio"
                name="channel"
                value={m.value}
                checked={method === m.value}
                onChange={() => setMethod(m.value)}
                className="sr-only"
              />
              {m.label}
            </label>
          ))}
        </div>
        <p aria-live="polite" className="rounded-xl border border-line bg-white p-3.5 text-[14px] text-body-on-soft">
          {chosen.body}
        </p>
      </fieldset>

      <div className="flex flex-col gap-2.5 rounded-xl border border-line bg-canvas/60 p-4">
        <b className="text-[14px]">Prefer to pay another way?</b>
        {others.map((m) => (
          <button
            key={m.value}
            type="button"
            onClick={() => setMethod(m.value)}
            className="flex items-start gap-2.5 rounded-lg text-left text-[13.5px] text-muted hover:text-ink"
          >
            <span className="inline-flex min-h-[26px] flex-none items-center rounded-full bg-stone-soft px-2.5 text-xs font-semibold text-stone-ink">
              {m.label}
            </span>
            <span>{m.body}</span>
          </button>
        ))}
      </div>

      <FormError message={state.error} />
      <SubmitButton pendingLabel="Opening Paystack…" disabled={disabled}>
        Pay {priceLabel}
      </SubmitButton>
      <p className="flex items-center justify-center gap-1.5 text-[12.5px] text-muted">
        <Icon d={icons.lock} className="size-4" />
        Secured by Paystack
      </p>
    </form>
  );
}
