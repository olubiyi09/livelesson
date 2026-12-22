import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminBody, AdminHeader, Skeleton, StatTile, StatusChip, Table, TabLinks } from "@/components/admin/parts";
import { SearchBox } from "@/components/admin/SearchBox";
import { channelLabel } from "@/components/student/parts";
import { buttonClasses } from "@/components/ui/Button";
import { Icon, icons } from "@/components/ui/Icon";
import { getAdmin } from "@/lib/admin/context";
import { listPayments, paymentStats, type PaymentStatus, type PaymentTab } from "@/lib/admin/data";
import { formatNaira } from "@/lib/packages";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Payments – LiveLesson admin" };

const statusChip: Record<PaymentStatus, { tone: "green" | "yellow" | "red" | "stone"; label: string }> = {
  paid: { tone: "green", label: "Paid" },
  pending: { tone: "yellow", label: "Pending" },
  failed: { tone: "stone", label: "Failed" },
  expired: { tone: "red", label: "Expired" },
};

const TABS: { value: PaymentTab; label: string }[] = [
  { value: "payments", label: "Payments" },
  { value: "active", label: "Active" },
  { value: "expired", label: "Expired" },
];

export default function PaymentsPage({ searchParams }: PageProps<"/admin/payments">) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Payments searchParams={searchParams} />
    </Suspense>
  );
}

async function Payments({ searchParams }: Pick<PageProps<"/admin/payments">, "searchParams">) {
  const { now } = await getAdmin();
  const params = await searchParams;
  const tab = TABS.find((t) => t.value === params.tab)?.value ?? "payments";
  const search = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const [stats, rows] = await Promise.all([paymentStats(now), listPayments({ tab, search: search || undefined, now })]);

  const href = (t: PaymentTab) => {
    const q = new URLSearchParams();
    if (t !== "payments") q.set("tab", t);
    if (search) q.set("q", search);
    const s = q.toString();
    return s ? `/admin/payments?${s}` : "/admin/payments";
  };
  const exportQuery = new URLSearchParams({ tab, ...(search ? { q: search } : {}) }).toString();

  return (
    <>
      <AdminHeader title="Payments and subscribers">
        <a href={`/admin/payments/export?${exportQuery}`} className={buttonClasses({ variant: "secondary", size: "sm" })}>
          <Icon d={icons.download} className="size-5" />
          Export CSV
        </a>
      </AdminHeader>
      <AdminBody>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile label="Revenue this month" value={formatNaira(stats.revenueThisMonth)} />
          <StatTile label="Active subscribers" value={stats.activeSubscribers} />
          <StatTile label="Expiring in 7 days" value={stats.expiringIn7Days} />
          <StatTile label="Expired subscribers" value={stats.expiredSubscribers} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabLinks label="Show" tabs={TABS.map((t) => ({ href: href(t.value), label: t.label, active: t.value === tab }))} />
          <SearchBox action="/admin/payments" value={search} placeholder="Search by student or reference" hidden={tab !== "payments" ? { tab } : undefined} />
        </div>
        <Table
          head={["Student", "Subscription", "Amount", "Method", "Date", "Status", "Access until"]}
          empty={!rows.length && <p className="p-4 text-[14px] text-muted">{search ? "Nothing matches your search." : "Nothing here yet."}</p>}
        >
          {rows.map((r) => (
            <tr key={r._id}>
              <td>
                <b className="block">{r.studentName}</b>
                <span className="text-[12px] text-muted">{r._id}</span>
              </td>
              <td>{r.packageName}</td>
              <td className="whitespace-nowrap">{formatNaira(r.amount)}</td>
              <td>{channelLabel(r.channel)}</td>
              <td className="whitespace-nowrap">{formatDate(r.paidAt ?? r.createdAt)}</td>
              <td>
                <StatusChip tone={statusChip[r.displayStatus].tone}>{statusChip[r.displayStatus].label}</StatusChip>
              </td>
              <td className="whitespace-nowrap">{r.expiresAt ? formatDate(r.expiresAt) : <span className="text-muted">None yet</span>}</td>
            </tr>
          ))}
        </Table>
        <p className="text-[12.5px] text-muted">
          Pending payments are students who opened the payment page but have not paid (or a bank transfer has not arrived yet).
        </p>
      </AdminBody>
    </>
  );
}
