/** Exams LessonLive prepares students for, and the profile options used during sign-up. */

export const EXAMS = ["JAMB", "WAEC", "NECO", "GCE"] as const;
export type ExamCode = (typeof EXAMS)[number];

export function isExamCode(value: string): value is ExamCode {
  return (EXAMS as readonly string[]).includes(value);
}

export const EXAM_NAMES: Record<ExamCode, string> = { JAMB: "JAMB UTME", WAEC: "WAEC", NECO: "NECO", GCE: "GCE" };

export const CLASS_LEVELS = ["SS1", "SS2", "SS3", "Finished secondary school"] as const;

export const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue",
  "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu",
  "FCT Abuja", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi",
  "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo",
  "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara",
] as const;
