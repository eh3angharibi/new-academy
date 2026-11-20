import { PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { db } from "@/lib/db";
import { fullName } from "@/lib/utils";
import { AuditLogTable, type AuditRow } from "@/modules/audit/ui/audit-log-table";

export const metadata = { title: "گزارش تغییرات" };

export default async function AuditLogPage() {
  await requirePage({ superOnly: true });
  const logs = await db.adminChangeLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 2000,
    include: { actor: { select: { firstName: true, lastName: true } } },
  });
  const rows: AuditRow[] = logs.map((l) => ({
    id: l.id,
    createdAt: l.createdAt.toISOString(),
    actor: l.actor ? fullName(l.actor) : "—",
    action: l.action,
    resource: l.resource,
    summary: l.summary ?? "",
    metadata: l.metadata ? JSON.stringify(l.metadata) : "",
  }));
  return (
    <>
      <PageHeader title="گزارش تغییرات" description="۲۰۰۰ تغییر آخر ادمین‌ها در سامانه" />
      <AuditLogTable rows={rows} />
    </>
  );
}
