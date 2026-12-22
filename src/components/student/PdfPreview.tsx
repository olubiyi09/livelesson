"use client";

import { useSyncExternalStore } from "react";

const WIDE = "(min-width: 1024px)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * The PDF shown inside the page, on wide screens only. Chrome on Android
 * cannot show a PDF inside a page, and a hidden frame would still download
 * the file, so on phones this renders nothing (the page shows Open and
 * Download buttons instead).
 */
export function PdfPreview({ src, title }: { src: string; title: string }) {
  const wide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
  if (!wide) return null;
  return (
    <iframe
      src={`${src}#view=FitH`}
      title={title}
      className="h-[70vh] min-h-[420px] w-full rounded-2xl border border-line bg-white"
    />
  );
}
