const questions = [
  {
    q: "What if I miss a class?",
    a: "Class notes are posted under the subject, so you can open them any time and catch up.",
  },
  {
    q: "Can I join from a cheap Android phone?",
    a: "Yes. You can join from a low-cost Android phone or from a computer browser.",
  },
  {
    q: "Why does a parent need to confirm?",
    a: "For students under 18, the law asks for a parent or guardian's consent. They get a link and confirm with a code.",
  },
  {
    q: "How do I pay if I have no card?",
    a: "Use bank transfer or USSD through Paystack. A parent can also pay from their own phone.",
  },
  {
    q: "Can I do JAMB and WAEC together?",
    a: "Yes. One subscription covers JAMB, WAEC, NECO and GCE, so there is nothing extra to buy. Filter your timetable by exam to see the classes for each.",
  },
];

export function Faq() {
  return (
    <section aria-labelledby="faq-title" className="container-page pb-12">
      <h2 id="faq-title" className="mb-6 text-[28px] sm:text-[34px]">
        Questions students and parents ask
      </h2>
      <dl className="overflow-hidden rounded-2xl border border-line bg-white">
        {questions.map((item) => (
          <div key={item.q} className="border-b border-line p-5 last:border-b-0">
            <dt className="font-semibold">{item.q}</dt>
            <dd className="mt-1.5 text-muted">{item.a}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
