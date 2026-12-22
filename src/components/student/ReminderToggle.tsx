"use client";

import { useOptimistic, useTransition } from "react";
import { setClassReminderAction } from "@/app/(student)/actions";
import { Icon, icons } from "@/components/ui/Icon";

/** "Email reminder at 7:00 pm" switch for one class. */
export function ReminderToggle({ classId, on, at }: { classId: string; on: boolean; at: string }) {
  const [optimisticOn, setOptimisticOn] = useOptimistic(on);
  const [, startTransition] = useTransition();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={optimisticOn}
      onClick={() =>
        startTransition(async () => {
          setOptimisticOn(!optimisticOn);
          await setClassReminderAction(classId, !optimisticOn);
        })
      }
      className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[13px] hover:bg-canvas ${optimisticOn ? "text-muted" : "text-muted/70"}`}
    >
      <Icon d={icons.bell} className="size-4" />
      {optimisticOn ? `Email reminder at ${at}` : `Remind me at ${at}`}
    </button>
  );
}
