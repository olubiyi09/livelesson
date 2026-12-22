"use client";

import { useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { Icon, icons } from "@/components/ui/Icon";

/** Copies the emails, one per line, to paste into a meeting app's invite list. */
export function CopyEmailsButton({ emails }: { emails: string[] }) {
  const [status, setStatus] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <button
        type="button"
        disabled={!emails.length}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(emails.join("\n"));
            setStatus(`Copied ${emails.length} ${emails.length === 1 ? "email" : "emails"}`);
          } catch {
            setStatus("Your browser blocked copying. Select the emails in the table instead.");
          }
        }}
        className={buttonClasses({ variant: "secondary", size: "sm", className: "disabled:cursor-not-allowed disabled:opacity-60" })}
      >
        <Icon d={icons.users} className="size-4" />
        {emails.length === 1 ? "Copy 1 email" : emails.length ? `Copy ${emails.length} emails` : "Copy emails"}
      </button>
      <span role="status" className="text-[12.5px] text-muted empty:hidden">
        {status}
      </span>
    </div>
  );
}
