import { buttonClasses } from "@/components/ui/Button";
import type { ClassSession } from "@/lib/db/collections";
import type { JoinState } from "@/lib/student/data";
import { JOIN_OPENS_BEFORE_MS, formatTime } from "@/lib/time";

/**
 * The Join button, or a note saying when it will appear. It is a form that
 * POSTs (opening it records attendance, and a GET must never change data);
 * it opens the class in a new tab.
 */
export function JoinButton({
  cls,
  state,
  size = "md",
  label = "Join now",
  dark = true,
}: {
  cls: ClassSession;
  state: JoinState;
  size?: "sm" | "md" | "lg";
  label?: string;
  dark?: boolean;
}) {
  if (state === "open") {
    return (
      <form action={`/classes/${cls._id}/go`} method="post" target="_blank" className={dark ? "w-full" : ""}>
        <button type="submit" className={buttonClasses({ variant: dark ? "sun" : "primary", size, className: dark ? "w-full" : "" })}>
          {label}
        </button>
      </form>
    );
  }
  const text =
    state === "waiting_for_link"
      ? "Waiting for your teacher to share the class link."
      : state === "ended"
        ? "This class has ended."
        : `The Join button appears at ${formatTime(new Date(cls.startsAt.getTime() - JOIN_OPENS_BEFORE_MS))}.`;
  return <p className={`text-[13px] ${dark ? "text-forest-text" : "text-muted"}`}>{text}</p>;
}
