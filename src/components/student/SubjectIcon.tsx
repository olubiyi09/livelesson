import { Icon, icons } from "@/components/ui/Icon";
import { SUBJECTS, type SubjectId, type SubjectTone } from "@/lib/subjects";

const subjectIcon: Partial<Record<SubjectId, string>> = {
  english: icons.openBook,
  maths: icons.bars,
  physics: icons.bolt,
  chemistry: icons.flask,
  biology: icons.leaf,
  economics: icons.bars,
  literature: icons.scroll,
  further_maths: icons.bars,
  accounting: icons.bars,
  commerce: icons.bars,
  agric: icons.leaf,
  geography: icons.leaf,
  government: icons.landmark,
  civic: icons.landmark,
  history: icons.scroll,
};

const toneClasses: Record<SubjectTone, string> = {
  blue: "bg-sky-soft text-sky-ink",
  yellow: "bg-sun-soft text-sun-ink",
  green: "bg-brand-soft text-brand-dark",
  red: "bg-danger-soft text-danger",
};

export function SubjectIcon({ subject }: { subject: SubjectId }) {
  return (
    <span
      aria-hidden="true"
      className={`grid size-11 flex-none place-items-center rounded-xl ${toneClasses[SUBJECTS[subject].tone]}`}
    >
      <Icon d={subjectIcon[subject] ?? icons.openBook} className="size-5" />
    </span>
  );
}
