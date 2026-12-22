import Link from "next/link";
import type { ReactNode } from "react";

/** White bar along the top of an admin page. */
export function AdminHeader({ title, intro, children }: { title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <header className="border-b border-line bg-white">
      <div className="flex min-h-[72px] flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-8">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-[22px]">{title}</h1>
          {intro && <p className="text-[13px] text-muted">{intro}</p>}
        </div>
        {children}
      </div>
    </header>
  );
}

export function AdminBody({ children }: { children: ReactNode }) {
  return <main id="main" className="flex flex-col gap-4 px-4 py-4 lg:px-8 lg:py-6">{children}</main>;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-line bg-white p-4 ${className}`}>{children}</section>;
}

/** "NEW SIGN-UPS / 42" tile. */
export function StatTile({ label, value, children }: { label: string; value: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-4">
      <div className="text-[11.5px] font-semibold tracking-[0.08em] text-muted uppercase">{label}</div>
      <div className="font-display text-[30px] leading-tight font-semibold">{value}</div>
      {children}
    </div>
  );
}

const statusTones = {
  green: "bg-brand-soft text-brand-dark",
  yellow: "bg-sun-soft text-sun-ink",
  red: "bg-danger-soft text-danger",
  stone: "bg-stone-soft text-stone-ink",
};

export function StatusChip({ tone, children }: { tone: keyof typeof statusTones; children: ReactNode }) {
  return (
    <span className={`inline-flex min-h-[26px] items-center rounded-full px-2.5 text-xs font-semibold whitespace-nowrap ${statusTones[tone]}`}>
      {children}
    </span>
  );
}

/** Table wrapper that scrolls sideways on small screens. */
export function Table({ head, children, empty }: { head: string[]; children: ReactNode; empty?: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-white">
      <table className="w-full min-w-[640px] border-collapse text-left text-[14px]">
        <thead className="bg-table-head">
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" className="border-b border-line px-4 py-3 text-[11.5px] font-semibold tracking-[0.08em] text-muted uppercase">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&>tr:last-child>td]:border-b-0 [&>tr>td]:border-b [&>tr>td]:border-line [&>tr>td]:px-4 [&>tr>td]:py-3">
          {children}
        </tbody>
      </table>
      {empty}
    </div>
  );
}

/** Segmented tabs that are plain links (the choice lives in the address). */
export function TabLinks({ tabs, label }: { tabs: { href: string; label: string; active: boolean }[]; label: string }) {
  return (
    <nav aria-label={label} className="inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-stone-soft p-1">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.active ? "page" : undefined}
          className={`grid min-h-10 flex-none place-items-center rounded-lg px-5 text-[14px] font-semibold ${t.active ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"}`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

export function Skeleton() {
  return (
    <div className="flex flex-col gap-3 p-6" aria-hidden="true">
      <div className="h-24 animate-pulse rounded-2xl bg-white" />
      <div className="h-64 animate-pulse rounded-2xl bg-white" />
    </div>
  );
}
