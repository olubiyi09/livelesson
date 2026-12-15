"use client";

import { useOptimistic, useTransition } from "react";
import { setEmailRemindersAction } from "@/app/(student)/actions";

/** On/off switch for all class reminder emails. */
export function EmailRemindersSwitch({ on, labelledBy }: { on: boolean; labelledBy: string }) {
  const [value, setValue] = useOptimistic(on);
  const [, startTransition] = useTransition();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      aria-labelledby={labelledBy}
      onClick={() =>
        startTransition(async () => {
          setValue(!value);
          await setEmailRemindersAction(!value);
        })
      }
      className={`relative h-7 w-11 flex-none rounded-full transition-colors ${value ? "bg-brand" : "bg-line-strong"}`}
    >
      <span className={`absolute top-1 left-1 size-5 rounded-full bg-white transition-transform ${value ? "translate-x-4" : ""}`} />
    </button>
  );
}
