import "server-only";
import { collections, type ExamSubjectsDoc } from "@/lib/db/collections";
import { EXAMS, type ExamCode } from "@/lib/exams";
import { SUBJECT_IDS, type SubjectId } from "@/lib/subjects";

export const DEFAULT_EXAM_SUBJECTS: Record<ExamCode, { subjects: SubjectId[]; required: SubjectId[] }> = {
  JAMB: {
    subjects: ["english", "maths", "physics", "chemistry", "biology", "economics", "government", "literature", "geography"],
    required: ["english"],
  },
  WAEC: {
    subjects: ["english", "maths", "civic", "physics", "chemistry", "biology", "economics", "government", "literature", "geography", "further_maths", "agric"],
    required: ["english", "maths", "civic"],
  },
  NECO: {
    subjects: ["english", "maths", "civic", "physics", "chemistry", "biology", "economics", "government", "literature", "geography", "further_maths", "agric"],
    required: ["english", "maths", "civic"],
  },
  GCE: {
    subjects: ["english", "maths", "physics", "chemistry", "biology", "economics", "government", "literature", "geography", "agric"],
    required: ["english", "maths"],
  },
};

export type ExamSubjects = Record<ExamCode, { subjects: SubjectId[]; required: SubjectId[] }>;

/** Each exam's subjects: what the admin saved, or the defaults. */
export async function getExamSubjects(): Promise<ExamSubjects> {
  const { examSubjects } = await collections();
  const saved = new Map((await examSubjects.find().toArray()).map((d: ExamSubjectsDoc) => [d._id, d]));
  return Object.fromEntries(
    EXAMS.map((exam) => {
      const doc = saved.get(exam);
      return [exam, doc ? { subjects: doc.subjects, required: doc.required } : DEFAULT_EXAM_SUBJECTS[exam]];
    }),
  ) as ExamSubjects;
}

/** Every subject any exam offers, in catalogue order: what the All-in-One package covers. */
export async function allOfferedSubjects(): Promise<SubjectId[]> {
  const byExam = await getExamSubjects();
  const offered = new Set(EXAMS.flatMap((e) => byExam[e].subjects));
  return SUBJECT_IDS.filter((s) => offered.has(s));
}
