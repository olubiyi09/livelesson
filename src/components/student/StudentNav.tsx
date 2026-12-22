"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { Icon, icons } from "@/components/ui/Icon";

const items = [
  { href: "/dashboard", label: "Home", short: "Home", icon: icons.home },
  { href: "/classes", label: "Classes", short: "Classes", icon: icons.calendar },
  { href: "/catchup", label: "CatchUp Edu", short: "CatchUp Edu", icon: icons.pen },
  { href: "/notes", label: "Notes", short: "Notes", icon: icons.notes },
  { href: "/account", label: "Account", short: "Account", icon: icons.user },
];

type IsActive = (href: string) => boolean;
const noneActive: IsActive = () => false;

function useActive(): IsActive {
  const pathname = usePathname();
  return (href) => pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Reading the URL must sit inside <Suspense> on pages with an id in the
 * address, so each nav shows without the highlight until the URL is known.
 */
export function SideNav() {
  return (
    <Suspense fallback={<SideNavLinks isActive={noneActive} />}>
      <SideNavCurrent />
    </Suspense>
  );
}

export function BottomNav() {
  return (
    <Suspense fallback={<BottomNavLinks isActive={noneActive} />}>
      <BottomNavCurrent />
    </Suspense>
  );
}

function SideNavCurrent() {
  return <SideNavLinks isActive={useActive()} />;
}

function BottomNavCurrent() {
  return <BottomNavLinks isActive={useActive()} />;
}

/** Sidebar links on wide screens. */
function SideNavLinks({ isActive }: { isActive: IsActive }) {
  return (
    <nav aria-label="Student" className="flex flex-col gap-1">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={isActive(item.href) ? "page" : undefined}
          className="flex min-h-11 items-center gap-3 rounded-xl px-3 font-semibold text-forest-text hover:bg-forest-card hover:text-white aria-[current=page]:bg-forest-card aria-[current=page]:text-white"
        >
          <Icon d={item.icon} className="size-5" />
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

/** Tab bar along the bottom on phones. */
function BottomNavLinks({ isActive }: { isActive: IsActive }) {
  return (
    <nav
      aria-label="Student"
      className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden"
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={isActive(item.href) ? "page" : undefined}
          className="flex min-h-[62px] flex-col items-center justify-center gap-1 text-[11px] font-semibold text-muted aria-[current=page]:text-brand"
        >
          <Icon d={item.icon} className="size-5" />
          {item.short}
        </Link>
      ))}
    </nav>
  );
}
