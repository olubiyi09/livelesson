import { Suspense } from "react";
import { signOutAction } from "@/app/(auth)/login/actions";
import { Logo } from "@/components/site/Logo";
import { initials } from "@/components/student/parts";
import { TeacherNav } from "@/components/teacher/TeacherNav";
import { getTeacher } from "@/lib/teacher/context";
import { getTeacherSubjects } from "@/lib/teacher/data";
import { SUBJECTS } from "@/lib/subjects";

/** Teacher area: dark sidebar on wide screens, links along the top on phones. */
export default function TeacherLayout({ children }: LayoutProps<"/staff">) {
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
        <TeacherNav />
        <div className="mt-auto hidden border-t border-forest-card pt-3 lg:block">
          <Suspense fallback={<div className="h-14" />}>
            <TeacherUser />
          </Suspense>
        </div>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

async function TeacherUser() {
  const { user } = await getTeacher();
  const subjects = await getTeacherSubjects(user.id);
  const role = subjects.length ? `${subjects.map((s) => SUBJECTS[s].name).join(", ")} teacher` : "Teacher";
  return (
    <div className="flex items-center gap-3 px-3 py-2">
      <span aria-hidden="true" className="grid size-10 flex-none place-items-center rounded-full bg-sun-soft text-sm font-bold text-sun-ink">
        {initials(user.name || "Teacher")}
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-white">{user.name}</div>
        <div className="truncate text-xs text-forest-muted">{role}</div>
      </div>
      <form action={signOutAction}>
        <button type="submit" className="min-h-11 text-xs font-semibold text-forest-text underline hover:text-white">
          Log out
        </button>
      </form>
    </div>
  );
}
