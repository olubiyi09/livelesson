import type { ReactNode } from "react";
import { Chip } from "@/components/ui/Chip";
import { getStudent } from "@/lib/student/context";
import { greeting } from "@/lib/time";
import { initials } from "./parts";

/** Name and subscription at the bottom of the sidebar. */
export async function SidebarUser() {
  const { profile, subscription } = await getStudent();
  return (
    <div className="flex items-center gap-3 px-3 py-2">
      <span aria-hidden="true" className="grid size-10 flex-none place-items-center rounded-full bg-sun-soft text-sm font-bold text-sun-ink">
        {initials(profile.name)}
      </span>
      <div className="min-w-0">
        <div className="truncate text-sm font-semibold text-white">{profile.name}</div>
        <div className="truncate text-xs text-forest-muted">{subscription ? `${subscription.packageName} package` : "Not subscribed yet"}</div>
      </div>
    </div>
  );
}

/** "Good evening, Chidera" with their subscription on the right. */
export async function GreetingHeader() {
  const { firstName, subscription, now } = await getStudent();
  return (
    <PageHeader>
      <div>
        <div className="text-[13px] text-muted">{greeting(now)}</div>
        <h1 className="text-[22px]">{firstName}</h1>
      </div>
      {subscription ? (
        <Chip className="hidden sm:inline-flex">{subscription.packageName} package</Chip>
      ) : (
        <Chip tone="yellow">Not subscribed yet</Chip>
      )}
    </PageHeader>
  );
}

/** White bar along the top of a student page. */
export function PageHeader({ children }: { children: ReactNode }) {
  return (
    <header className="border-b border-line bg-canvas lg:bg-white">
      <div className="flex min-h-[72px] flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-8">{children}</div>
    </header>
  );
}

/** Page content area. */
export function PageBody({ children, narrow = false }: { children: ReactNode; narrow?: boolean }) {
  return (
    <main id="main" className={`flex flex-col gap-4 px-4 py-4 lg:px-8 lg:py-6 ${narrow ? "max-w-[720px]" : ""}`}>{children}</main>
  );
}
