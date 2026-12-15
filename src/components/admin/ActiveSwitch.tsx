"use client";

import { useOptimistic, useTransition } from "react";
import { setPackageActiveAction } from "@/app/admin/actions";

/** "Active / Hidden" switch on a package card. */
export function ActiveSwitch({ id, name, active }: { id: string; name: string; active: boolean }) {
  const [on, setOn] = useOptimistic(active);
  const [, startTransition] = useTransition();
  return (
    <div className="flex items-center gap-2">
      <span className="text-[13px] text-muted">{on ? "Active" : "Hidden"}</span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={`Show ${name} to students`}
        onClick={() =>
          startTransition(async () => {
            setOn(!on);
            await setPackageActiveAction(id, !on);
          })
        }
        className={`relative h-7 w-11 flex-none rounded-full transition-colors ${on ? "bg-brand" : "bg-line-strong"}`}
      >
        <span className={`absolute top-1 left-1 size-5 rounded-full bg-white transition-transform ${on ? "translate-x-4" : ""}`} />
      </button>
    </div>
  );
}
