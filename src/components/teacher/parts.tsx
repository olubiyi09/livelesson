import { StatusChip } from "@/components/admin/parts";
import type { ClassDoc } from "@/lib/db/collections";

/** "Link added" or "Link needed" for a weekly class. */
export function LinkStatus({ cls }: { cls: Pick<ClassDoc, "link"> }) {
  return cls.link ? <StatusChip tone="green">Link added</StatusChip> : <StatusChip tone="yellow">Link needed</StatusChip>;
}

/** "1.4 MB" */
export function fileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
