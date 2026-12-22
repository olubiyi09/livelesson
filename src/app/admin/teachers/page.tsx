import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminBody, AdminHeader, Card, Skeleton, StatusChip, Table } from "@/components/admin/parts";
import { InviteTeacherForm, ResetPasswordButton } from "@/components/admin/TeacherForms";
import { getAdmin } from "@/lib/admin/context";
import { getExamSubjects, listTeachers } from "@/lib/admin/data";
import { EXAMS } from "@/lib/exams";
import { SUBJECTS } from "@/lib/subjects";

export const metadata: Metadata = { title: "Teachers – LiveLesson admin" };

export default function TeachersPage() {
  return (
    <>
      <AdminHeader title="Teachers" />
      <Suspense fallback={<Skeleton />}>
        <Teachers />
      </Suspense>
    </>
  );
}

async function Teachers() {
  await getAdmin();
  const [teachers, examSubjects] = await Promise.all([listTeachers(), getExamSubjects()]);
  const offered = [...new Set(EXAMS.flatMap((e) => examSubjects[e].subjects))];

  return (
    <AdminBody>
      <div className="grid gap-4 xl:grid-cols-[1fr_400px] xl:items-start">
        <Table
          head={["Teacher", "Subjects", "Status", ""]}
          empty={!teachers.length && <p className="p-4 text-[14px] text-muted">No teachers yet. Add your first one.</p>}
        >
          {teachers.map((t) => (
            <tr key={t.id}>
              <td>
                <b className="block">{t.name}</b>
                <span className="text-[12.5px] text-muted">{t.email}</span>
              </td>
              <td>{t.subjects.length ? t.subjects.map((s) => SUBJECTS[s].name).join(", ") : <span className="text-muted">None set</span>}</td>
              <td>{t.invited ? <StatusChip tone="yellow">Invited</StatusChip> : <StatusChip tone="green">Active</StatusChip>}</td>
              <td>
                <ResetPasswordButton userId={t.id} label={t.invited ? "Resend invite" : "Reset password"} />
              </td>
            </tr>
          ))}
        </Table>
        <Card>
          <InviteTeacherForm subjects={offered} />
        </Card>
      </div>
    </AdminBody>
  );
}
