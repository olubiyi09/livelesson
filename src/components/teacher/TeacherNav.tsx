"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { Icon, icons } from "@/components/ui/Icon";

const items = [
  { href: "/staff", label: "Dashboard", icon: icons.home },
  { href: "/staff/timetable", label: "Timetable", icon: icons.calendar },
  { href: "/staff/notes", label: "Class notes", icon: icons.file },
  { href: "/staff/students", label: "My students", icon: icons.users },
];

type IsActive = (href: string) => boolean;

/** Sidebar on wide screens; a scrolling row of links on phones. */
export function TeacherNav() {
  return (
    <Suspense fallback={<Links isActive={() => false} />}>
      <CurrentLinks />
    </Suspense>
  );
}

function CurrentLinks() {
  const pathname = usePathname();
  return <Links isActive={(href) => (href === "/staff" ? pathname === href : pathname.startsWith(href))} />;
}

function Links({ isActive }: { isActive: IsActive }) {
  return (
    <nav aria-label="Teacher" className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
      {items.map((item) => (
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
    </nav>
  );
}
