/**
 * Fills the development database with sample packages, classes and notes so
 * the student pages have something to show.
 *
 *   npm run seed-dev
 *
 * Classes are placed around the current time (one starts in about 10 minutes),
 * so run it again whenever you want a fresh timetable. It only removes what it
 * added before (marked `sample: true`). Refuses to run with NODE_ENV=production.
 *
 * Uses MONGODB_URI from .env.local. If it is empty, it uses the local
 * development database, so `npm run dev` must be running.
 */
import { MongoClient, ObjectId } from "mongodb";
import type { ExamCode } from "../src/lib/exams.ts";
import type { SubjectId } from "../src/lib/subjects.ts";

try {
  process.loadEnvFile(".env.local");
} catch {
  // No .env.local: use the environment as it is.
}
if (process.env.NODE_ENV === "production") {
  console.error("seed-dev is for development databases only.");
  process.exit(1);
}

const MIN = 60_000;
const DAY = 24 * 60 * MIN;
const SAMPLE_LINK = "https://meet.google.com/";
const SAMPLE_PDF = "/samples/sample-notes.pdf";

const teachers: Partial<Record<SubjectId, string>> = {
  english: "Mrs. Bello",
  maths: "Mr. Adebayo",
  physics: "Mr. Okafor",
  chemistry: "Dr. Nwosu",
  biology: "Mrs. Eze",
  economics: "Mr. Lawal",
  government: "Mrs. Danjuma",
  literature: "Ms. Okon",
};

const topics: Partial<Record<SubjectId, string[]>> = {
  english: ["Lexis and structure", "Comprehension", "Summary writing", "Oral English"],
  maths: ["Simultaneous equations", "Indices and logarithms", "Quadratic equations", "Probability"],
  physics: ["Projectile motion", "Waves", "Vectors and scalars", "Newton's laws of motion"],
  chemistry: ["Mole concept", "Acids and bases", "Periodic table", "Organic chemistry basics"],
  biology: ["Cell structure", "Genetics", "Ecology", "Nutrition in plants"],
  economics: ["Demand and supply", "Elasticity", "National income", "Money and banking"],
  government: ["Constitution", "Arms of government", "Federalism", "Electoral systems"],
  literature: ["Poetry devices", "Drama", "Prose set texts", "Figures of speech"],
};

const science: SubjectId[] = ["english", "maths", "physics", "chemistry", "biology"];
const all = Object.keys(teachers) as SubjectId[];
const topicsOf = (s: SubjectId) => topics[s]!;
const teacherOf = (s: SubjectId) => teachers[s]!;

const packages = [
  { _id: "jamb-science", name: "JAMB Science", exams: ["JAMB"] as ExamCode[], subjects: science, price: 15000, sort: 1 },
  { _id: "waec-all", name: "WAEC All subjects", exams: ["WAEC"] as ExamCode[], subjects: all, price: 20000, sort: 2 },
  { _id: "jamb-waec-science", name: "JAMB + WAEC Science", exams: ["JAMB", "WAEC"] as ExamCode[], subjects: science, price: 30000, sort: 3 },
];

/** Midnight in Nigeria (UTC+1) at the start of today, plus `days`, at `hour`:`minute`. */
function watTime(days: number, hour: number, minute = 0) {
  const key = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
  return new Date(new Date(`${key}T00:00:00+01:00`).getTime() + days * DAY + (hour * 60 + minute) * MIN);
}

const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27028/lessonlive?replicaSet=rs0";
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });

try {
  const db = client.db(process.env.MONGODB_DB || undefined);
  const now = new Date();

  // Packages: sample prices so the payment flow can be tried.
  for (const pkg of packages) {
    await db.collection("packages").updateOne(
      { _id: pkg._id as never },
      {
        $set: { ...pkg, periodLabel: "one term", durationDays: 90, active: true, sample: true },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true },
    );
  }

  // Classes: one starting in about 10 minutes, then 3 a day for a week.
  await db.collection("classes").deleteMany({ sample: true });
  const classes = [];
  const slots = [
    [17, 0],
    [18, 30],
    [19, 30],
  ] as const;
  let n = 0;
  const startSoon = new Date(Math.ceil((now.getTime() + 10 * MIN) / (5 * MIN)) * 5 * MIN);
  classes.push(makeClass("physics", topicsOf("physics")[0], ["JAMB", "WAEC"], startSoon, true));
  // A class from yesterday, so ended classes show too.
  classes.push(makeClass("maths", topicsOf("maths")[3], ["JAMB"], watTime(-1, 17), true));
  for (let day = 0; day < 8; day++) {
    for (const [h, m] of slots) {
      const start = watTime(day, h, m);
      if (start.getTime() < startSoon.getTime() + 60 * MIN && start.getTime() > startSoon.getTime() - 60 * MIN) continue;
      const subject = all[n % all.length];
      const exams: ExamCode[] = science.includes(subject) ? (n % 2 ? ["JAMB"] : ["JAMB", "WAEC"]) : ["WAEC"];
      classes.push(makeClass(subject, topicsOf(subject)[(day + n) % 4], exams, start, day === 0));
      n++;
    }
  }
  await db.collection("classes").insertMany(classes);

  // Notes: a few per subject, plus extra materials.
  await db.collection("notes").deleteMany({ sample: true });
  const notes = [];
  for (const [i, subject] of all.entries()) {
    for (let k = 0; k < 3; k++) {
      notes.push({
        _id: new ObjectId(),
        subject,
        title: topicsOf(subject)[k],
        teacherName: teacherOf(subject),
        kind: "note",
        fileName: `${topicsOf(subject)[k]}.pdf`,
        fileUrl: SAMPLE_PDF,
        pages: 2,
        uploadedAt: new Date(now.getTime() - (k * 2 + (i % 3)) * DAY - 3 * 60 * MIN),
        sample: true,
      });
    }
    notes.push({
      _id: new ObjectId(),
      subject,
      title: "Formula sheet",
      teacherName: teacherOf(subject),
      kind: "material",
      fileName: "Formula sheet.pdf",
      fileUrl: SAMPLE_PDF,
      uploadedAt: new Date(now.getTime() - 5 * DAY),
      sample: true,
    });
  }
  await db.collection("notes").insertMany(notes);

  console.log(`Added ${packages.length} packages, ${classes.length} classes and ${notes.length} notes.`);
  console.log(`The first class starts at ${startSoon.toLocaleTimeString("en-GB", { timeZone: "Africa/Lagos", hour: "numeric", minute: "2-digit", hour12: true })} (Nigeria time).`);
} catch (error) {
  console.error((error as Error).message);
  if (!process.env.MONGODB_URI) console.error("MONGODB_URI is empty, so this needs `npm run dev` to be running.");
  process.exitCode = 1;
} finally {
  await client.close();
}

function makeClass(subject: SubjectId, topic: string, exams: ExamCode[], startsAt: Date, withLink: boolean) {
  return {
    _id: new ObjectId(),
    subject,
    topic,
    exams,
    teacherName: teacherOf(subject),
    startsAt,
    endsAt: new Date(startsAt.getTime() + 60 * MIN),
    ...(withLink ? { link: SAMPLE_LINK } : {}),
    createdAt: new Date(),
    sample: true,
  };
}
