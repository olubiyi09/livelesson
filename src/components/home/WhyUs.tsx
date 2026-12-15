import { Chip } from "@/components/ui/Chip";

const rows = [
  ["Live teacher, with chat and questions in class", "Every class"],
  ["Class notes posted under each subject", "Every class"],
  ["Timetable and email reminders for every class", "Every class"],
  ["Access to CatchUp Edu to practise past questions", "Every package"],
];

export function WhyUs() {
  return (
    <section aria-labelledby="why-title" className="container-page pb-12">
      <h2 id="why-title" className="mb-2 text-[28px] sm:text-[34px]">
        Why students choose LessonLive
      </h2>
      <p className="mb-6 text-muted">
        Other apps offer live lessons and recordings too. Here is what we focus
        on.
      </p>

      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13.5px]">
            <thead>
              <tr className="bg-table-head text-left">
                <th scope="col" className="eyebrow border-b border-line px-3.5 py-2.5">
                  What matters to you
                </th>
                <th
                  scope="col"
                  className="eyebrow border-b border-line px-3.5 py-2.5 text-brand-dark"
                >
                  LessonLive
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([feature, value]) => (
                <tr key={feature} className="border-b border-line last:border-b-0">
                  <th scope="row" className="px-3.5 py-3 text-left font-semibold">
                    {feature}
                  </th>
                  <td className="px-3.5 py-3">
                    <Chip>{value}</Chip>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
