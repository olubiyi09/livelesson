/**
 * Teacher profiles for the public pages. The ones marked `sample` come from the
 * design and are not real people: they show in development only, so the live
 * site never presents them as LiveLesson's teachers. Add real teachers here
 * (without `sample`) before launch; later these come from teacher accounts.
 */
export type Teacher = {
  initials: string;
  /** Avatar colours. */
  tone: string;
  name: string;
  subjects: string;
  bio: string;
  /** Shown on the landing page as well as the Teachers page. */
  featured?: boolean;
  /** A made-up profile from the design: never shown in production. */
  sample?: boolean;
};

export const TEACHERS: Teacher[] = [
  {
    initials: "TA",
    tone: "bg-brand-soft text-brand-dark",
    name: "Mr. Adebayo",
    subjects: "Mathematics · WAEC · JAMB",
    bio: "12 years teaching Mathematics · B.Ed. Mathematics · Breaks hard topics into small steps.",
    sample: true,
    featured: true,
  },
  {
    initials: "NE",
    tone: "bg-sun-soft text-sun-ink",
    name: "Mrs. Ngozi Eze",
    subjects: "Use of English · JAMB · WAEC",
    bio: "10 years teaching English · B.A. English · Helps students write clearly and answer comprehension with confidence.",
    sample: true,
    featured: true,
  },
  {
    initials: "EO",
    tone: "bg-sky-soft text-sky-ink",
    name: "Mr. Emeka Okonkwo",
    subjects: "Physics · JAMB · WAEC",
    bio: "9 years teaching Physics · B.Sc. Physics · Explains formulas with everyday examples.",
    sample: true,
    featured: true,
  },
  {
    initials: "FB",
    tone: "bg-brand-soft text-brand-dark",
    name: "Mrs. Funke Bello",
    subjects: "Chemistry · JAMB · WAEC",
    bio: "11 years teaching Chemistry · B.Sc. Chemistry · Patient with calculations and practicals.",
    sample: true,
  },
  {
    initials: "GW",
    tone: "bg-brand-soft text-brand-dark",
    name: "Miss Grace Williams",
    subjects: "Biology · WAEC · NECO · JAMB",
    bio: "7 years teaching Biology · B.Sc. Biology · Draws every diagram step by step.",
    sample: true,
    featured: true,
  },
  {
    initials: "DJ",
    tone: "bg-sun-soft text-sun-ink",
    name: "Mr. Daniel Johnson",
    subjects: "Economics · WAEC · NECO · JAMB",
    bio: "8 years teaching Economics · B.Sc. Economics · Links every topic to real life in Nigeria.",
    sample: true,
  },
  {
    initials: "IM",
    tone: "bg-sky-soft text-sky-ink",
    name: "Mr. Ibrahim Musa",
    subjects: "Government · WAEC · NECO · JAMB",
    bio: "9 years teaching Government · B.A. Political Science · Makes long topics easy to remember.",
    sample: true,
  },
  {
    initials: "CN",
    tone: "bg-brand-soft text-brand-dark",
    name: "Mrs. Chioma Nwosu",
    subjects: "Literature in English · WAEC · NECO · JAMB",
    bio: "10 years teaching Literature in English · B.A. English · Brings the set books to life.",
    sample: true,
  },
];

/** The profiles the public pages may show: sample ones only outside production. */
export function publicTeachers(): Teacher[] {
  if (process.env.NODE_ENV !== "production") return TEACHERS;
  return TEACHERS.filter((t) => !t.sample);
}

/** True when the profiles on show are the design's samples (development only). */
export function showingSampleTeachers() {
  return publicTeachers().some((t) => t.sample);
}
