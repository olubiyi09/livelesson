import { buttonClasses } from "@/components/ui/Button";
import type { ClassDoc } from "@/lib/db/collections";
import type { JoinState } from "@/lib/student/data";
import { JOIN_OPENS_BEFORE_MS, formatTime } from "@/lib/time";

/**
 * The Join button, or a note saying when it will appear. It is a plain link
 * (not prefetched) because opening it records attendance.
 */
export function JoinButton({
  cls,
  state,
  size = "md",
  label = "Join now",
  dark = true,
}: {
  cls: ClassDoc;
  state: JoinState;
  size?: "sm" | "md" | "lg";
  label?: string;
  dark?: boolean;
}) {
  if (state === "open") {
    return (
      <a href={`/classes/${cls._id}/go`} target="_blank" rel="noopener" className={buttonClasses({ variant: dark ? "sun" : "primary", size, className: dark ? "w-full" : "" })}>
        {label}
      </a>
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
