import { LinkButton } from "@/components/ui/button";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { AddIcon } from "@/components/ui/icons";
import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { ASSIGNMENT_STATUSES, ASSIGNMENTS_HREF } from "@/modules/assignments/constants";
import { assignmentService } from "@/modules/assignments/service";
import { AssignmentTable } from "@/modules/assignments/ui/assignment-table";

export const metadata = { title: "اتصال فرد و شغل" };

const TABS = [{ value: "", label: "همه" }, ...ASSIGNMENT_STATUSES];

export default async function AssignmentsPage({ searchParams }: PageProps<"/admin/hr/assignments">) {
  const user = await requirePage({ permission: "admin.hr_core" });
  const { status } = await searchParams;
  const active = typeof status === "string" && TABS.some((t) => t.value === status) ? status : "current";
  const all = await assignmentService.list(user, new URLSearchParams());
  const rows = active ? all.filter((a) => a.status === active) : all;
  const count = (v: string) => (v ? all.filter((a) => a.status === v).length : all.length);
  return (
    <>
      <PageHeader
        title="اتصال فرد و شغل"
        description="چه کسی، روی کدام صندلی، از چه تاریخی — با سوابق کامل"
        actions={
          <LinkButton href={`${ASSIGNMENTS_HREF}/new`} icon={<AddIcon />}>
            انتصاب جدید
          </LinkButton>
        }
      />
      <Card>
        <FilterTabs
          label="وضعیت انتصاب"
          tabs={TABS.map((t) => ({
            href: `${ASSIGNMENTS_HREF}?status=${t.value}`,
            label: t.label,
            count: count(t.value),
            active: active === t.value,
          }))}
        />
        <AssignmentTable rows={rows} />
      </Card>
    </>
  );
}
