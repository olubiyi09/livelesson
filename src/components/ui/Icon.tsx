import type { ReactNode } from "react";
import type { Tone } from "./Chip";

/** Line icon from the design: 24×24, 2px round stroke. `d` is the SVG path. */
export function Icon({
  d,
  className = "size-5",
}: {
  d: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`flex-none fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] ${className}`}
    >
      <path d={d} />
    </svg>
  );
}

export const icons = {
  check: "M5 12l5 5 9-10",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
  help: "M12 21a9 9 0 100-18 9 9 0 000 18zM9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.2M12 17h.01",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  video: "M3 7h12v10H3zM15 11l6-3v8l-6-3",
  book: "M4 4.5A2.5 2.5 0 016.5 2H20v17H6.5A2.5 2.5 0 004 21.5z",
  wifi: "M2 8a15 15 0 0120 0M5 12a10 10 0 0114 0M9 16a5 5 0 016 0M12 20h.01",
  lock: "M5 11h14v9H5zM8 11V8a4 4 0 018 0v3",
  users: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 3.5a4 4 0 010 7M18 14a7 7 0 014 7",
  megaphone: "M3 10v4h3l6 4V6L6 10zM16 9a3 3 0 010 6M19 7a6 6 0 010 10",
  plus: "M12 5v14M5 12h14",
  clock: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2",
  close: "M6 6l12 12M18 6L6 18",
  card: "M3 6h18v12H3zM3 10h18",
  bell: "M6 16V11a6 6 0 1112 0v5l2 2H4zM10 21h4",
  pen: "M4 20l4-1 11-11-3-3L5 16z",
  home: "M3 11l9-7 9 7M5 9.5V20h14V9.5",
  notes: "M5 3h14v18l-7-4-7 4z",
  file: "M7 3h7l5 5v13H7zM14 3v5h5",
  image: "M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4M15 9h.01",
  download: "M12 4v11M7 10l5 5 5-5M5 20h14",
  upload: "M12 20V9M7 14l5-5 5 5M5 4h14",
  external: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  chevronDown: "M6 9l6 6 6-6",
  chevronRight: "M9 6l6 6-6 6",
  chevronLeft: "M15 6l-6 6 6 6",
  back: "M19 12H5M11 6l-6 6 6 6",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4",
  info: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 8h.01M11 12h1v5h1",
  mic: "M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4",
  // Subjects
  bars: "M5 20V10M10 20V4M15 20v-7M20 20H3",
  openBook: "M4 5h7v15H4zM13 5h7v15h-7z",
  bolt: "M13 3L5 13h6l-1 8 8-10h-6z",
  flask: "M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3M7.5 15h9",
  leaf: "M5 19c0-9 6-14 14-14 0 8-5 14-14 14zM5 19l7-7",
  landmark: "M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 21h18",
  scroll: "M8 4h11v13a3 3 0 01-3 3H6a3 3 0 01-3-3v-1h11v1a3 3 0 003 3M8 4a3 3 0 00-3 3v9",
};

/** A green tick, used for the bullet lists across the page. */
export function CheckItem({
  children,
  className = "",
  iconClassName = "size-4 text-brand",
}: {
  children: ReactNode;
  className?: string;
  iconClassName?: string;
}) {
  return (
    <li className={`flex items-start gap-2 ${className}`}>
      <Icon d={icons.check} className={`mt-0.5 ${iconClassName}`} />
      <span>{children}</span>
    </li>
  );
}

const boxTones: Record<Exclude<Tone, "white">, string> = {
  green: "bg-brand-soft text-brand-dark",
  yellow: "bg-sun-soft text-sun-ink",
  blue: "bg-sky-soft text-sky-ink",
  stone: "bg-stone-soft text-ink",
};

export function IconBox({
  d,
  tone = "green",
}: {
  d: string;
  tone?: Exclude<Tone, "white">;
}) {
  return (
    <span
      className={`grid size-11 flex-none place-items-center rounded-xl ${boxTones[tone]}`}
    >
      <Icon d={d} />
    </span>
  );
}
