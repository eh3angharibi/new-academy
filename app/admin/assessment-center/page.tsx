import { LinkButton } from "@/components/ui/button";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { AddIcon, IndicatorIcon, JobIcon, UsersIcon } from "@/components/ui/icons";
import { Card, PageHeader } from "@/components/ui/layout";
import {
  AC_HREF,
  AC_TITLE,
  ASSESSORS_HREF,
  CENTER_STATUSES,
  CRITERIA_HREF,
  TOOLS_HREF,
} from "@/modules/assessment-centers/kinds";
import { centerService } from "@/modules/assessment-centers/service";
import { CenterTable } from "@/modules/assessment-centers/ui/center-table";
import { acPage } from "@/modules/assessment-centers/ui/page-context";

export const metadata = { title: AC_TITLE };

const TABS = [{ value: "", label: "همه" }, ...CENTER_STATUSES];

export default async function AssessmentCentersPage({ searchParams }: PageProps<"/admin/assessment-center">) {
  const user = await acPage();
  const { status } = await searchParams;
  const active = typeof status === "string" && TABS.some((t) => t.value === status) ? status : "";
  const all = await centerService.list(user, new URLSearchParams());
  const rows = active ? all.filter((c) => c.status === active) : all;
  return (
    <>
      <PageHeader
        title={AC_TITLE}
        description="اجرای کانون‌ها (انتصابات و استعدادیابی): تیم ارزیابان، تمرین‌ها، شرکت‌کنندگان و ارزیابی کیفیت خود کانون"
        actions={
          <>
            <LinkButton href={ASSESSORS_HREF} variant="outline" icon={<UsersIcon />}>
              بانک ارزیابان
            </LinkButton>
            <LinkButton href={TOOLS_HREF} variant="outline" icon={<JobIcon />}>
              بانک ابزار و تمرین
            </LinkButton>
            <LinkButton href={CRITERIA_HREF} variant="outline" icon={<IndicatorIcon />}>
              معیارهای کیفیت کانون
            </LinkButton>
            <LinkButton href={`${AC_HREF}/new`} icon={<AddIcon />}>
              کانون جدید
            </LinkButton>
          </>
        }
      />
      <Card>
        <FilterTabs
          label="وضعیت"
          tabs={TABS.map((t) => ({
            href: t.value ? `${AC_HREF}?status=${t.value}` : AC_HREF,
            label: t.label,
            count: t.value ? all.filter((c) => c.status === t.value).length : all.length,
            active: active === t.value,
          }))}
        />
        <CenterTable rows={rows} />
      </Card>
    </>
  );
}
