import { Logo } from "@/components/site/Logo";
import { Icon, icons } from "@/components/ui/Icon";

const points = [
  "Learn live with a teacher and ask questions",
  "See your timetable and join with one tap",
  "Notes after every class, on any phone or laptop",
];

/** Log-in and sign-up screens: dark side panel on wide screens, form on the right. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-screen min-[860px]:grid-cols-2">
      <aside className="sticky top-0 hidden h-screen flex-col justify-between gap-8 bg-forest px-16 py-12 text-white min-[860px]:flex">
        <Logo tone="light" />
        <div className="flex max-w-[460px] flex-col gap-5">
          <h2 className="text-4xl leading-[1.15]">
            Live classes for JAMB, WAEC, NECO and GCE
          </h2>
          <ul className="flex flex-col gap-3.5 text-base text-forest-text">
            {points.map((p) => (
              <li key={p} className="flex items-start gap-2">
                <span className="grid size-[22px] flex-none place-items-center rounded-full bg-brand text-white">
                  <Icon d={icons.check} className="size-4" />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-forest-muted">One subscription covers every exam and subject.</p>
      </aside>

      <main id="main" className="flex justify-center px-4 pt-6 pb-10 min-[860px]:items-center min-[860px]:px-16 min-[860px]:py-12">
        <div className="flex w-full max-w-[420px] flex-col gap-6">{children}</div>
      </main>
    </div>
  );
}
