import { Suspense } from "react";
import { signOutAction } from "@/app/(auth)/login/actions";
import { AdminNav } from "@/components/admin/AdminNav";
import { Logo } from "@/components/site/Logo";
import { initials } from "@/components/student/parts";
import { getAdmin } from "@/lib/admin/context";

/** Admin area: dark sidebar on wide screens, links along the top on phones. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="flex flex-col gap-3 bg-forest p-3 lg:sticky lg:top-0 lg:h-screen lg:gap-6 lg:pt-5">
        <div className="flex items-center justify-between px-3">
          <Logo tone="light" />
          <form action={signOutAction} className="lg:hidden">
            <button type="submit" className="min-h-11 px-2 text-sm font-semibold text-forest-text hover:text-white">
              Log out
            </button>
          </form>
        </div>
        <AdminNav />
        <div className="mt-auto hidden border-t border-forest-card pt-3 lg:block">
          <Suspense fallback={<div className="h-14" />}>
            <AdminUser />
          </Suspense>
        </div>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

async function AdminUser() {
  const { user } = await getAdmin();
  return (
    <div className="flex items-center gap-3 px-3 py-2">
      <span aria-hidden="true" className="grid size-10 flex-none place-items-center rounded-full bg-sky-soft text-sm font-bold text-sky-ink">
        {initials(user.name || "Admin")}
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-white">{user.name || "Admin"}</div>
        <div className="text-xs text-forest-muted">Full access</div>
      </div>
      <form action={signOutAction}>
        <button type="submit" className="min-h-11 text-xs font-semibold text-forest-text underline hover:text-white">
          Log out
        </button>
      </form>
    </div>
  );
}
