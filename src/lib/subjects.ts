/**
 * Every subject LessonLive can teach. Which of them each exam offers is set by
 * the admin on the Subjects page (see DEFAULT_EXAM_SUBJECTS for the start).
 * Subjects taught on LessonLive. Packages, classes and notes refer to a
 * subject by its id. `name` is the full name (timetable, notes); `short` is
 * the label on package chips.
 */
export const SUBJECTS = {
  english: { name: "Use of English", short: "English", tone: "blue" },
  maths: { name: "Mathematics", short: "Maths", tone: "yellow" },
  physics: { name: "Physics", short: "Physics", tone: "green" },
  chemistry: { name: "Chemistry", short: "Chemistry", tone: "red" },
  biology: { name: "Biology", short: "Biology", tone: "green" },
  economics: { name: "Economics", short: "Economics", tone: "yellow" },
  government: { name: "Government", short: "Government", tone: "blue" },
  literature: { name: "Literature in English", short: "Literature", tone: "red" },
  further_maths: { name: "Further Mathematics", short: "Further Maths", tone: "yellow" },
  civic: { name: "Civic Education", short: "Civic", tone: "blue" },
  geography: { name: "Geography", short: "Geography", tone: "green" },
  agric: { name: "Agricultural Science", short: "Agric", tone: "green" },
  commerce: { name: "Commerce", short: "Commerce", tone: "yellow" },
  accounting: { name: "Financial Accounting", short: "Accounting", tone: "yellow" },
  crs: { name: "Christian Religious Studies", short: "CRS", tone: "blue" },
  irs: { name: "Islamic Studies", short: "IRS", tone: "blue" },
  history: { name: "History", short: "History", tone: "red" },
  computer: { name: "Computer Studies", short: "Computer", tone: "blue" },
  yoruba: { name: "Yoruba", short: "Yoruba", tone: "red" },
  igbo: { name: "Igbo", short: "Igbo", tone: "red" },
  hausa: { name: "Hausa", short: "Hausa", tone: "red" },
} as const;

export type SubjectId = keyof typeof SUBJECTS;
export type SubjectTone = (typeof SUBJECTS)[SubjectId]["tone"];

export const SUBJECT_IDS = Object.keys(SUBJECTS) as SubjectId[];

export function isSubjectId(value: unknown): value is SubjectId {
  return typeof value === "string" && value in SUBJECTS;
}

export function subjectName(id: SubjectId) {
  return SUBJECTS[id].name;
}

/** Ready-made subject groups for the package form. */
export const SCIENCE_SET: SubjectId[] = ["english", "maths", "physics", "chemistry", "biology"];
export const ARTS_SET: SubjectId[] = ["english", "maths", "government", "literature", "crs"];
