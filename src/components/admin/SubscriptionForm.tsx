"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveSubscriptionAction } from "@/app/admin/actions";
import { Field, FormError, Select, TextInput } from "@/components/forms/Field";
import { initialFormState } from "@/components/forms/form-state";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { buttonClasses } from "@/components/ui/Button";
import { PERIODS } from "@/lib/admin/periods";

export type SubscriptionFormValues = { name: string; price: string; period: string; active: boolean };

/** "Edit package": name, price, how long it lasts and whether students can subscribe. */
export function SubscriptionForm({ initial }: { initial: SubscriptionFormValues }) {
  const [state, action] = useActionState(saveSubscriptionAction, initialFormState);
  const [active, setActive] = useState(initial.active);
  const errors = state.fieldErrors ?? {};
  const v = state.values ?? {};

  return (
    <form action={action} className="flex flex-col gap-4">
      <div>
        <h2 className="text-[17px]">Edit package</h2>
        <p className="text-[13px] text-muted">Students see this on their dashboard and subscribe to it.</p>
      </div>
      <Field id="p-name" label="Name" error={errors.name}>
        <TextInput id="p-name" name="name" defaultValue={(v.name as string) ?? initial.name} error={errors.name} maxLength={40} />
      </Field>
      <div>
        <span className="mb-1.5 block text-[13px] font-semibold">Includes</span>
        <p className="rounded-xl border-[1.5px] border-line bg-canvas px-3.5 py-3 text-[14px] text-body-on-soft">
          All exams (JAMB, WAEC, NECO, GCE) and all subjects. This is fixed: the subjects on offer come from the Subjects page.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field id="p-price" label="Price (₦)" error={errors.price}>
          <TextInput
            id="p-price"
            name="price"
            inputMode="numeric"
            defaultValue={(v.price as string) ?? initial.price}
            error={errors.price}
            placeholder="15000"
          />
        </Field>
        <Field id="p-period" label="Valid for" error={errors.period}>
          <Select id="p-period" name="period" defaultValue={(v.period as string) ?? initial.period}>
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl border-[1.5px] border-brand-border bg-brand-soft px-3.5 font-semibold text-brand-dark">
        Show to students
        <input type="checkbox" name="active" checked={active} onChange={(e) => setActive(e.target.checked)} className="peer sr-only" />
        <span aria-hidden="true" className="relative h-7 w-11 rounded-full bg-line-strong transition-colors peer-checked:bg-brand peer-focus-visible:ring-3 peer-focus-visible:ring-sky/40 after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4" />
      </label>
      <FormError message={state.error} />
      <div className="flex gap-3">
        <Link href="/admin/subscription" className={buttonClasses({ variant: "secondary" })}>
          Discard
        </Link>
        <SubmitButton compact pendingLabel="Saving…">
          Save changes
        </SubmitButton>
      </div>
      <p className="text-[12.5px] text-muted">
        Changes apply to new payments and renewals. Students who already paid keep the price and length they paid for.
      </p>
    </form>
  );
}
