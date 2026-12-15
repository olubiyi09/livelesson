import { Suspense } from "react";
import { Logo } from "@/components/site/Logo";
import { BottomNav, SideNav } from "@/components/student/StudentNav";
import { SidebarUser } from "@/components/student/StudentHeader";

/** Student area: dark sidebar on wide screens, tab bar along the bottom on phones. */
export default function StudentLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_1fr] print:block">
      <aside className="sticky top-0 hidden h-screen flex-col gap-6 bg-forest p-3 pt-5 lg:flex print:hidden">
        <div className="px-3">
          <Logo tone="light" />
        </div>
        <SideNav />
        <div className="mt-auto border-t border-forest-card pt-3">
          <Suspense fallback={<div className="h-14" />}>
            <SidebarUser />
          </Suspense>
        </div>
      </aside>
      <div className="min-w-0 pb-[84px] lg:pb-0">{children}</div>
      <BottomNav />
    </div>
  );
}
