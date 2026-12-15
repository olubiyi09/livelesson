import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminBody, AdminHeader, Skeleton, StatusChip, Table } from "@/components/admin/parts";
import { SearchBox } from "@/components/admin/SearchBox";
import { getAdmin } from "@/lib/admin/context";
import { listStudents, type StudentStatus } from "@/lib/admin/data";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Users – LessonLive admin" };

const statusChip: Record<StudentStatus, { tone: "green" | "yellow" | "red" | "stone"; label: string }> = {
  active: { tone: "green", label: "Active" },
  pending: { tone: "yellow", label: "Pending payment" },
  expired: { tone: "red", label: "Expired" },
  signed_up: { tone: "stone", label: "Signed up" },
};

export default function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Users searchParams={searchParams} />
    </Suspense>
  );
}

async function Users({ searchParams }: Pick<PageProps<"/admin/users">, "searchParams">) {
  const { now } = await getAdmin();
  const { q } = await searchParams;
  const search = typeof q === "string" ? q.trim().slice(0, 80) : "";
  const { students, total } = await listStudents({ search: search || undefined, now });

  return (
    <>
      <AdminHeader title="Students" intro={`${total} ${total === 1 ? "student" : "students"}${search ? ` match “${search}”` : ""}`}>
        <SearchBox action="/admin/users" value={search} placeholder="Search by name or email" />
      </AdminHeader>
      <AdminBody>
        <Table
          head={["Student", "Email", "Package", "Status", "Access until"]}
          empty={!students.length && <p className="p-4 text-[14px] text-muted">{search ? "No students match." : "No students yet."}</p>}
        >
          {students.map((s) => (
            <tr key={s.id}>
              <td className="font-semibold">{s.name}</td>
              <td className="text-muted">{s.email}</td>
              <td>{s.packageName ?? <span className="text-muted">No package yet</span>}</td>
              <td>
                <StatusChip tone={statusChip[s.status].tone}>{statusChip[s.status].label}</StatusChip>
              </td>
              <td className="whitespace-nowrap">
                {s.accessUntil ? formatDate(s.accessUntil) : <span className="text-muted">{s.status === "pending" ? "None yet" : "None"}</span>}
              </td>
            </tr>
          ))}
        </Table>
        {total > students.length && <p className="text-[13px] text-muted">Showing the newest {students.length}. Search to find others.</p>}
        <p className="text-[13px] text-muted">
          Students sign up themselves. Teachers are added from the{" "}
          <Link href="/admin/teachers" className="font-semibold text-brand underline">
            Teachers
          </Link>{" "}
          page.
        </p>
      </AdminBody>
    </>
  );
}
