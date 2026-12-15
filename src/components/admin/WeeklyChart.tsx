"use client";

import { useState } from "react";

type Week = { label: string; range: string; signups: number; revenue: number };

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

/** Bars for the last 6 weeks; the current week is highlighted. Sign-ups or revenue, one at a time. */
export function WeeklyChart({ weeks }: { weeks: Week[] }) {
  const [measure, setMeasure] = useState<"signups" | "revenue">("signups");
  const values = weeks.map((w) => w[measure]);
  const max = Math.max(1, ...values);
  const format = (n: number) => (measure === "revenue" ? naira(n) : String(n));
  const title = measure === "signups" ? "Sign-ups per week" : "Revenue per week";

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[17px]">{title}</h2>
        <div role="group" aria-label="Measure" className="inline-flex gap-1 rounded-xl bg-stone-soft p-1">
          {(["signups", "revenue"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={measure === m}
              onClick={() => setMeasure(m)}
              className="min-h-10 rounded-lg px-4 text-[14px] font-semibold text-muted aria-pressed:bg-white aria-pressed:text-ink aria-pressed:shadow-sm"
            >
              {m === "signups" ? "Sign-ups" : "Revenue"}
            </button>
          ))}
        </div>
      </div>

      <div aria-hidden="true" className="grid h-[200px] grid-cols-6 items-end gap-0.5 border-b border-line">
        {weeks.map((w, i) => {
          const current = i === weeks.length - 1;
          const v = w[measure];
          return (
            <div key={w.label} className="group relative flex h-full flex-col justify-end px-1.5">
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-lg bg-ink px-2 py-1 text-xs whitespace-nowrap text-white group-hover:block">
                {w.range}: {format(v)}
              </span>
              {current && <span className="mb-1 text-center text-xs font-semibold">{format(v)}</span>}
              <div
                className={`rounded-t-[4px] ${current ? "bg-sun" : "bg-brand"} group-hover:opacity-85`}
                style={{ height: `${v ? Math.max(2, (v / max) * 100) : 0}%` }}
              />
            </div>
          );
        })}
      </div>
      <div aria-hidden="true" className="-mt-2 grid grid-cols-6 text-center text-xs font-semibold text-muted">
        {weeks.map((w, i) => (
          <span key={w.label}>{i === weeks.length - 1 ? "This week" : w.label}</span>
        ))}
      </div>

      <table className="sr-only">
        <caption>{title}, last 6 weeks</caption>
        <thead>
          <tr>
            <th scope="col">Week</th>
            <th scope="col">{measure === "signups" ? "Sign-ups" : "Revenue"}</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w.label}>
              <th scope="row">{w.range}</th>
              <td>{format(w[measure])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-[12.5px] text-muted">The yellow bar is this week so far.</p>
    </section>
  );
}
