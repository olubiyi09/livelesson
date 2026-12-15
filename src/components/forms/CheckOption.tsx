import type { ComponentProps, ReactNode } from "react";
import { Icon, icons } from "@/components/ui/Icon";

/**
 * A checkbox drawn as the bordered option tile from the design.
 * Works as a real checkbox: keyboard, screen readers and forms.
 */
export function CheckOption({
  children,
  trailing,
  className = "",
  ...input
}: Omit<ComponentProps<"input">, "type"> & {
  children: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <label
      className={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border-[1.5px] border-line-strong bg-white px-3.5 py-2.5 text-sm font-semibold has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand-dark has-disabled:cursor-not-allowed has-disabled:opacity-55 has-focus-visible:ring-3 has-focus-visible:ring-sky/40 ${className}`}
    >
      <input type="checkbox" className="peer sr-only" {...input} />
      <span className="grid size-[22px] flex-none place-items-center rounded-md border-2 border-line-strong bg-white text-white peer-checked:border-brand peer-checked:bg-brand">
        <Icon d={icons.check} className="size-3.5 stroke-[3]" />
      </span>
      <span className="flex-1">{children}</span>
      {trailing}
    </label>
  );
}
