"use client";

import { buttonClasses } from "@/components/ui/Button";
import { Icon, icons } from "@/components/ui/Icon";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={buttonClasses({ variant: "secondary", size: "sm", className: "print:hidden" })}>
      <Icon d={icons.download} className="size-5" />
      Save or print
    </button>
  );
}
