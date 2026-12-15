import Link from "next/link";

export function AnnouncementBar() {
  return (
    <div className="bg-ink text-white">
      <div className="container-page flex min-h-11 flex-wrap items-center justify-center gap-x-3 py-1.5 text-center">
        <span className="text-[13px]">
          Live classes for JAMB, WAEC, NECO and GCE. Start this year, or get
          ahead for next.
        </span>
        <Link
          href="#inside"
          className="inline-flex min-h-11 items-center font-bold text-sun hover:underline"
        >
          See what a class is like →
        </Link>
      </div>
    </div>
  );
}
