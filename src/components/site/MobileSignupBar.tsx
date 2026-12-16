"use client";

import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";

/**
 * Sign-up button pinned to the bottom of the screen on phones.
 * With `watch` (the id of another Sign up button), the bar stays hidden while
 * that button is on screen or still below it, and slides up once it has been
 * scrolled past, so two Sign up buttons never show at once.
 */
export function MobileSignupBar({ watch }: { watch?: string }) {
  const [visible, setVisible] = useState(!watch);

  useEffect(() => {
    const target = watch ? document.getElementById(watch) : null;
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => {
      // Show only once the button has gone off the top of the screen.
      setVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [watch]);

  return (
    <div
      inert={!visible}
      className={`fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white px-4 py-2.5 transition-transform duration-200 motion-reduce:transition-none md:hidden ${
        visible ? "translate-y-0" : "translate-y-full"
      }`}
    >
      <ButtonLink href="/signup" className="min-h-[52px]! w-full">
        Sign up
      </ButtonLink>
    </div>
  );
}
