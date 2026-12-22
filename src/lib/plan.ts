import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { collections, type PackageDoc } from "@/lib/db/collections";
import { allOfferedSubjects, DEFAULT_EXAM_SUBJECTS } from "@/lib/exam-subjects";
import { EXAMS } from "@/lib/exams";
import { SUBJECT_IDS, type SubjectId } from "@/lib/subjects";

/**
 * LiveLesson sells one subscription: the All-in-One package. It covers every
 * exam (JAMB, WAEC, NECO, GCE) and every subject. The admin sets its price,
 * how long it lasts and whether students can buy it; it is stored as the one
 * record in `packages` with this id.
 */
export const PLAN_ID = "all-in-one";

/** Cache tag for the plan and its subjects, cleared when the admin saves either. */
export const PLAN_TAG = "plan";

/** Used until the admin saves the package for the first time. */
export const DEFAULT_PLAN: PackageDoc = {
  _id: PLAN_ID,
  name: "All-in-One",
  periodLabel: "one term",
  durationDays: 90,
  active: true,
  createdAt: new Date(0),
};

/** The All-in-One package as saved by the admin, or the defaults. */
export async function getPlan(): Promise<PackageDoc> {
  const { packages } = await collections();
  return (await packages.findOne({ _id: PLAN_ID })) ?? DEFAULT_PLAN;
}

/** The plan if students can buy it now (shown to students, with a price). */
export async function getBuyablePlan(): Promise<PackageDoc | null> {
  const plan = await getPlan();
  return plan.active && plan.price ? plan : null;
}

export type PublicPlan = Pick<PackageDoc, "name" | "price" | "periodLabel" | "active"> & { subjects: SubjectId[] };

function defaultSubjects() {
  const offered = new Set(EXAMS.flatMap((e) => DEFAULT_EXAM_SUBJECTS[e].subjects));
  return SUBJECT_IDS.filter((s) => offered.has(s));
}

/**
 * The plan for public pages (the landing page pricing card). Cached, and never
 * throws: without a database it falls back to the defaults, so the page still
 * builds and shows "₦[PRICE]".
 */
export async function getPublicPlan(): Promise<PublicPlan> {
  "use cache";
  cacheTag(PLAN_TAG);
  // In production without a database there is nothing to read: don't wait for a connection.
  if (!process.env.MONGODB_URI && process.env.NODE_ENV === "production") {
    cacheLife("hours");
    return { ...pick(DEFAULT_PLAN), price: undefined, subjects: defaultSubjects() };
  }
  try {
    const [plan, subjects] = await Promise.all([getPlan(), allOfferedSubjects()]);
    cacheLife("hours");
    return { ...pick(plan), subjects };
  } catch (error) {
    console.error("[plan] Could not read the package:", (error as Error).message);
    cacheLife("minutes");
    return { ...pick(DEFAULT_PLAN), price: undefined, subjects: defaultSubjects() };
  }
}

function pick(plan: PackageDoc) {
  return { name: plan.name, price: plan.price, periodLabel: plan.periodLabel, active: plan.active };
}
