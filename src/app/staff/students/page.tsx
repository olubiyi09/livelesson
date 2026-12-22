import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminBody, AdminHeader, Skeleton, TabLinks, Table } from "@/components/admin/parts";
import { CopyEmailsButton } from "@/components/teacher/CopyEmailsButton";
import { formatClock, WEEKDAYS } from "@/lib/classes";
import { SUBJECTS } from "@/lib/subjects";
import { getTeacher } from "@/lib/teacher/context";
import { STUDENT_WINDOW_DAYS, getTeacherClasses, getTeacherStudents } from "@/lib/teacher/data";
import { relativeDay } from "@/lib/time";

export const metadata: Metadata = { title: "My students – LiveLesson teacher" };

export default function TeacherStudentsPage({ searchParams }: PageProps<"/staff/students">) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Students searchParams={searchParams} />
    </Suspense>
  );
}

async function Students({ searchParams }: Pick<PageProps<"/staff/students">, "searchParams">) {
  const { user, now } = await getTeacher();
  const params = await searchParams;
  const classes = await getTeacherClasses(user.id);
  const all = await getTeacherStudents(classes.map((c) => c._id), now);
  const label = new Map(
    classes.map((c) => [String(c._id), `${SUBJECTS[c.subject].name} · ${WEEKDAYS[c.weekday - 1].short} ${formatClock(c.startMinute)}`]),
  );
  const chosen = typeof params.class === "string" && label.has(params.class) ? params.class : undefined;
  const students = chosen ? all.filter((s) => s.classIds.includes(chosen)) : all;
  const withStudents = classes.filter((c) => all.some((s) => s.classIds.includes(String(c._id))));

  return (
    <>
      <AdminHeader title="My students" intro={`Students who joined one of your classes in the last ${STUDENT_WINDOW_DAYS} days.`}>
        <CopyEmailsButton emails={students.map((s) => s.email)} />
      </AdminHeader>
      <AdminBody>
        {withStudents.length > 1 && (
          <TabLinks
            label="Class"
            tabs={[{ href: "/staff/students", label: "All classes", active: !chosen }].concat(
              withStudents.map((c) => ({
                href: `/staff/students?class=${c._id}`,
                label: label.get(String(c._id))!,
                active: chosen === String(c._id),
              })),
            )}
          />
        )}
        <Table
          head={["Student", "Email", "Classes", "Last joined"]}
          empty={
            !students.length && (
              <p className="p-4 text-[13px] text-muted">
                No students yet. Students show here after they tap Join for one of your classes.
              </p>
            )
          }
        >
          {students.map((s) => (
            <tr key={s.id}>
              <td className="font-semibold">{s.name}</td>
              <td className="break-all">{s.email}</td>
              <td className="text-[13px] text-muted">{s.classIds.map((id) => label.get(id)).filter(Boolean).join(", ")}</td>
              <td className="text-[13px] whitespace-nowrap text-muted">{relativeDay(s.lastJoinedAt, now)}</td>
            </tr>
          ))}
        </Table>
        <p className="text-[12.5px] text-muted">
          To invite students on your meeting app, copy the emails and paste them into its invite list. Use them only for your classes.
        </p>
      </AdminBody>
    </>
  );
}
