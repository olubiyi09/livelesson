/**
 * Fills the development database with the All-in-One package (if it is not
 * set up yet), sample classes and notes, so the student pages have something
 * to show.
 *
 *   npm run seed-dev
 *
 * Classes are weekly ("every Monday at 5:00 pm"). One is placed on today's
 * weekday about 10 minutes from now, so the Join button can be tried; run it
 * again whenever you want that again. It only removes what it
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



const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27028/lessonlive?replicaSet=rs0";
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });

try {
  const db = client.db(process.env.MONGODB_DB || undefined);
  const now = new Date();

  // The one package (see src/lib/plan.ts). Old sample packages from before
  // All-in-One are removed. A price the admin already set is kept.
  await db.collection("packages").deleteMany({ _id: { $ne: "all-in-one" as never } });
  await db.collection("packages").updateOne(
    { _id: "all-in-one" as never },
    {
      $setOnInsert: { name: "All-in-One", price: 15000, periodLabel: "one term", durationDays: 90, active: true, createdAt: now },
    },
    { upsert: true },
  );

  // Weekly classes: 3 a day, Monday to Saturday, plus one on today's weekday
  // starting in about 10 minutes (so the Join button can be tried).
  await db.collection("classes").deleteMany({ sample: true });
  const classes = [];
  const startSoon = new Date(Math.ceil((now.getTime() + 10 * MIN) / (5 * MIN)) * 5 * MIN);
  const todayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(now);
  const sunday0 = new Date(`${todayKey}T12:00:00Z`).getUTCDay();
  const today = sunday0 === 0 ? 7 : sunday0;
  const soonMinute = Math.round((startSoon.getTime() - new Date(`${todayKey}T00:00:00+01:00`).getTime()) / MIN);
  if (soonMinute + 60 <= 24 * 60) classes.push(makeClass("physics", topicsOf("physics")[0], ["JAMB", "WAEC"], today, soonMinute, true));
  const slots = [17 * 60, 18 * 60 + 30, 19 * 60 + 30];
  let n = 0;
  for (let weekday = 1; weekday <= 6; weekday++) {
    for (const minute of slots) {
      // Leave room around the "starts soon" class on today's weekday.
      if (weekday === today && Math.abs(minute - soonMinute) < 60) continue;
      const subject = all[n % all.length];
      const exams: ExamCode[] = science.includes(subject)
        ? ([["JAMB"], ["JAMB", "WAEC"], ["NECO"], ["WAEC", "GCE"]] as ExamCode[][])[n % 4]
        : n % 2
          ? ["WAEC", "NECO"]
          : ["GCE"];
      classes.push(makeClass(subject, topicsOf(subject)[n % 4], exams, weekday, minute, n % 3 !== 2));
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

  console.log(`Set up the All-in-One package, and added ${classes.length} classes and ${notes.length} notes.`);
  if (soonMinute + 60 <= 24 * 60) {
    console.log(`A class starts today at ${startSoon.toLocaleTimeString("en-GB", { timeZone: "Africa/Lagos", hour: "numeric", minute: "2-digit", hour12: true })} (Nigeria time), and every week at that time.`);
  }
} catch (error) {
  console.error((error as Error).message);
  if (!process.env.MONGODB_URI) console.error("MONGODB_URI is empty, so this needs `npm run dev` to be running.");
  process.exitCode = 1;
} finally {
  await client.close();
}

function makeClass(subject: SubjectId, topic: string, exams: ExamCode[], weekday: number, startMinute: number, withLink: boolean) {
  return {
    _id: new ObjectId(),
    subject,
    topic,
    exams,
    teacherName: teacherOf(subject),
    weekday,
    startMinute,
    durationMinutes: 60,
    ...(withLink ? { link: SAMPLE_LINK } : {}),
    createdAt: new Date(),
    sample: true,
  };
}
