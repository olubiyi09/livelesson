/** How long the subscription lasts, as offered in the Edit package form. */
export const PERIODS = [
  { value: "30", label: "One month" },
  { value: "90", label: "One term" },
  { value: "180", label: "Two terms" },
  { value: "365", label: "One year" },
] as const;

export function periodValue(durationDays: number) {
  return PERIODS.find((p) => Number(p.value) === durationDays)?.value ?? "90";
}
