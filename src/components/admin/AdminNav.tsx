"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { Icon, icons } from "@/components/ui/Icon";

const groups = [
  {
    label: null,
    items: [
      { href: "/admin", label: "Overview", icon: icons.bars },
      { href: "/admin/users", label: "Users", icon: icons.users },
      { href: "/admin/teachers", label: "Teachers", icon: icons.user },
    ],
  },
  {
    label: "Content",
    items: [
      { href: "/admin/subjects", label: "Subjects", icon: icons.notes },
      { href: "/admin/timetable", label: "Timetable", icon: icons.calendar },
    ],
  },
  {
    label: "Money",
    items: [
      { href: "/admin/subscription", label: "Subscription", icon: icons.card },
      { href: "/admin/payments", label: "Payments", icon: icons.check },
    ],
  },
  {
    label: "Talk to users",
    items: [{ href: "/admin/announcements", label: "Announcements", icon: icons.megaphone }],
  },
];

type IsActive = (href: string) => boolean;

function useActive(): IsActive {
  const pathname = usePathname();
  return (href) => (href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
}

/** Sidebar on wide screens; a scrolling row of links on phones. */
export function AdminNav() {
  return (
    <Suspense fallback={<Links isActive={() => false} />}>
      <CurrentLinks />
    </Suspense>
  );
}

function CurrentLinks() {
  return <Links isActive={useActive()} />;
}

function Links({ isActive }: { isActive: IsActive }) {
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto lg:flex-col lg:gap-4 lg:overflow-visible">
      {groups.map((group) => (
        <div key={group.label ?? "main"} className="flex gap-1 lg:flex-col">
          {group.label && (
            <div className="hidden px-3 pb-1 text-[11px] font-semibold tracking-[0.08em] text-forest-muted uppercase lg:block">
              {group.label}
            </div>
          )}
          {group.items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className="flex min-h-11 flex-none items-center gap-3 rounded-xl px-3 text-[14px] font-semibold whitespace-nowrap text-forest-text hover:bg-forest-card hover:text-white aria-[current=page]:bg-forest-card aria-[current=page]:text-white"
            >
              <Icon d={item.icon} className="size-5" />
              {item.label}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}
