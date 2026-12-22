import Link from "next/link";
import type { ReactNode } from "react";
import { Chip, type Tone } from "@/components/ui/Chip";
import { Icon, icons } from "@/components/ui/Icon";
import type { ClassDoc, NoteDoc, SubscriptionDoc } from "@/lib/db/collections";
import type { ExamCode } from "@/lib/exams";
import { SUBJECTS } from "@/lib/subjects";
import { relativeDay } from "@/lib/time";

export const examTone: Record<ExamCode, Tone> = { JAMB: "blue", WAEC: "yellow", NECO: "green", GCE: "stone" };

/** `onGreen`: the chips sit on a light green card, where the green chip would vanish, so it turns white. */
export function ExamChips({ exams, onGreen = false }: { exams: ExamCode[]; onGreen?: boolean }) {
  return (
    <>
      {exams.map((exam) => (
        <Chip key={exam} tone={onGreen && examTone[exam] === "green" ? "white" : examTone[exam]}>
          {exam}
        </Chip>
      ))}
    </>
  );
}

/** "Physics: Projectile motion" */
export function classTitle(cls: Pick<ClassDoc, "subject" | "topic">) {
  return cls.topic ? `${SUBJECTS[cls.subject].name}: ${cls.topic}` : SUBJECTS[cls.subject].name;
}

/** White card with a title and an optional link on the right. */
export function Panel({
  title,
  link,
  children,
  className = "",
}: {
  title: string;
  link?: { href: string; label: string };
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-line bg-white p-4 ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
        <h2 className="text-[17px]">{title}</h2>
        {link && (
          <Link href={link.href} className="text-[13px] font-semibold text-brand underline">
            {link.label}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/** A row in a list: icon, title, detail, and something on the right. */
export function ListRow({
  icon,
  title,
  detail,
  end,
  href,
}: {
  icon: ReactNode;
  title: ReactNode;
  detail: ReactNode;
  end?: ReactNode;
  href?: string;
}) {
  const text = (
    <div className="min-w-0 flex-1">
      <div className="truncate font-semibold">{title}</div>
      <div className="truncate text-[12.5px] text-muted">{detail}</div>
    </div>
  );
  // The link covers the icon and text only, so a button or link in `end` is not nested inside it.
  return (
    <div className="flex items-center gap-3 border-b border-line py-3 last:border-b-0 last:pb-0">
      {href ? (
        <Link href={href} className="-my-1 flex min-w-0 flex-1 items-center gap-3 rounded-lg py-1 hover:bg-canvas/60">
          {icon}
          {text}
        </Link>
      ) : (
        <>
          {icon}
          {text}
        </>
      )}
      {end}
    </div>
  );
}

export function FileIcon({ image = false }: { image?: boolean }) {
  return (
    <span aria-hidden="true" className="grid size-11 flex-none place-items-center rounded-xl bg-stone-soft text-ink">
      <Icon d={image ? icons.image : icons.file} className="size-5" />
    </span>
  );
}

export function NoteRow({ note, now }: { note: NoteDoc; now: Date }) {
  return (
    <ListRow
      href={`/notes/${note._id}`}
      icon={<FileIcon />}
      title={note.title}
      detail={`${SUBJECTS[note.subject].name} · ${relativeDay(note.uploadedAt, now)} · PDF`}
      end={
        <a
          href={note.fileUrl}
          download={note.fileName}
          aria-label={`Download ${note.title}`}
          className="grid size-10 place-items-center rounded-lg text-ink hover:bg-canvas"
        >
          <Icon d={icons.download} className="size-5" />
        </a>
      }
    />
  );
}

/** Initials for the avatar circle: "Chidera Okafor" → "CO". */
export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

/** "Card ending 4081", "Bank transfer", "USSD"... for receipts. */
export function paidWithLabel(sub: Pick<SubscriptionDoc, "channel" | "cardLast4">) {
  return sub.channel === "card" && sub.cardLast4 ? `Card ending ${sub.cardLast4}` : channelLabel(sub.channel);
}

/** "Card", "USSD", ... from Paystack's channel name. */
export function channelLabel(channel?: string) {
  const labels: Record<string, string> = { card: "Card", bank_transfer: "Bank transfer", ussd: "USSD", bank: "Bank", test: "Test payment" };
  return labels[channel ?? ""] ?? "Online payment";
}
