import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";

const infoIcon = "M12 21a9 9 0 100-18 9 9 0 000 18zM12 8h.01M11 12h1v5h1";
const lockIcon = "M5 11h14v9H5zM8 11V8a4 4 0 018 0v3";

const tones = {
  green: { box: "border-brand-border bg-brand-soft", icon: "text-brand-dark", text: "text-body-on-soft", d: infoIcon },
  yellow: { box: "border-[#f0dda6] bg-sun-soft", icon: "text-sun-ink", text: "text-[#4a3500]", d: infoIcon },
  plain: { box: "border-line bg-white", icon: "text-ink", text: "text-muted", d: lockIcon },
};

export function Notice({
  tone = "green",
  children,
}: {
  tone?: keyof typeof tones;
  children: ReactNode;
}) {
  const t = tones[tone];
  return (
    <div className={`flex items-start gap-3 rounded-2xl border p-4 ${t.box}`}>
      <Icon d={t.d} className={`size-5 ${t.icon}`} />
      <p className={`text-[13px] ${t.text}`}>{children}</p>
    </div>
  );
}

/**
 * Shows the code from the mock sign-in provider so the flow can be tested
 * without a terminal. Only ever rendered outside production.
 */
export function DevCodeNotice({ code, link }: { code?: string; link?: string }) {
  if (process.env.NODE_ENV === "production" || (!code && !link)) return null;
  return (
    <div className="rounded-2xl border-2 border-dashed border-sky/40 bg-sky-soft p-3 text-[12.5px] text-sky-ink">
      <b>Mock sign-in (development only).</b>{" "}
      {code && (
        <>
          The code is <b className="font-display text-sm tracking-widest">{code}</b>.{" "}
        </>
      )}
      {link && (
        <>
          Parent&apos;s link:{" "}
          <a href={link} className="font-semibold underline break-all">
            {link}
          </a>
        </>
      )}
    </div>
  );
}
