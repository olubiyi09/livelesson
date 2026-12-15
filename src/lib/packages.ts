import type { ExamCode } from "./exams";

/**
 * Example packages from the design. The admin will create the real ones
 * (name, exams, subjects, price and period) once the admin dashboard exists.
 */
export type ExamPackage = {
  id: string;
  name: string;
  exams: ExamCode[];
  subjects: string[];
  /** In naira. Undefined until the admin sets it. */
  price?: number;
  /** e.g. "one term". Undefined until the admin sets it. */
  period?: string;
};

export const SAMPLE_PACKAGES: ExamPackage[] = [
  {
    id: "jamb-science",
    name: "JAMB Science",
    exams: ["JAMB"],
    subjects: ["English", "Maths", "Physics", "Chemistry", "Biology"],
  },
  {
    id: "waec-all",
    name: "WAEC All subjects",
    exams: ["WAEC"],
    subjects: ["English", "Maths", "Physics", "Chemistry", "Biology", "Economics", "Government", "Literature"],
  },
  {
    id: "jamb-waec-science",
    name: "JAMB + WAEC Science",
    exams: ["JAMB", "WAEC"],
    subjects: ["English", "Maths", "Physics", "Chemistry", "Biology"],
  },
];

export function formatNaira(amount: number) {
  return `₦${amount.toLocaleString("en-NG")}`;
}
