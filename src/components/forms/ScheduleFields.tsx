import { Field, Select } from "@/components/forms/Field";
import { WEEKDAYS } from "@/lib/classes";

/** Every half hour from 6:00 am to 9:30 pm. */
const TIMES = Array.from({ length: 32 }, (_, i) => {
  const h = 6 + Math.floor(i / 2);
  const m = i % 2 ? "30" : "00";
  const label = `${h % 12 || 12}:${m} ${h < 12 ? "am" : "pm"}`;
  return { value: `${String(h).padStart(2, "0")}:${m}`, label };
});

const DURATIONS = [
  { value: "30", label: "30 minutes" },
  { value: "45", label: "45 minutes" },
  { value: "60", label: "1 hour" },
  { value: "90", label: "1 hour 30 minutes" },
  { value: "120", label: "2 hours" },
];

/** Day of the week, start time and length of a weekly class. Read on the server with readSchedule(). */
export function ScheduleFields({
  prefix,
  weekday,
  time,
  duration,
  errors,
}: {
  prefix: string;
  weekday: string;
  time: string;
  duration: string;
  errors: Record<string, string>;
}) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Field id={`${prefix}-weekday`} label="Every" error={errors.weekday}>
          <Select id={`${prefix}-weekday`} name="weekday" defaultValue={weekday} error={errors.weekday}>
            {WEEKDAYS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.long}
              </option>
            ))}
          </Select>
        </Field>
        <Field id={`${prefix}-time`} label="Time" error={errors.time}>
          <Select id={`${prefix}-time`} name="time" defaultValue={time} error={errors.time}>
            {TIMES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field id={`${prefix}-duration`} label="Length" error={errors.duration}>
        <Select id={`${prefix}-duration`} name="duration" defaultValue={duration} error={errors.duration}>
          {DURATIONS.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </Select>
      </Field>
    </>
  );
}
