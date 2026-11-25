import { LinkButton } from "@/components/ui/button";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { AddIcon, CourseIcon } from "@/components/ui/icons";
import { Card, PageHeader } from "@/components/ui/layout";
import { COURSES_HREF, COURSES_TITLE } from "@/modules/learning-courses/kinds";
import { learningPage } from "@/modules/learning-courses/ui/page-context";
import { RUN_STATUSES, RUNS_HREF, RUNS_TITLE } from "@/modules/learning-runs/kinds";
import { runService } from "@/modules/learning-runs/service";
import { RunTable } from "@/modules/learning-runs/ui/run-table";

export const metadata = { title: RUNS_TITLE };

const TABS = [{ value: "", label: "همه" }, ...RUN_STATUSES];

export default async function RunsPage({ searchParams }: PageProps<"/admin/learning/runs">) {
  const user = await learningPage();
  const { status } = await searchParams;
  const active = typeof status === "string" && TABS.some((t) => t.value === status) ? status : "";
  const all = await runService.list(user, new URLSearchParams());
  const rows = active ? all.filter((r) => r.status === active) : all;
  return (
    <>
      <PageHeader
        title={RUNS_TITLE}
        description="کلاس‌ها و نوبت‌های برگزاری دوره‌ها با شرکت‌کنندگان، حضور و غیاب، ارزشیابی و لایسنس اسپات‌پلیر؛ اجراهای پایان‌یافته آرشیو آموزش‌اند"
        actions={
          <>
            <LinkButton href={COURSES_HREF} variant="outline" icon={<CourseIcon />}>
              {COURSES_TITLE}
            </LinkButton>
            <LinkButton href={`${RUNS_HREF}/new`} icon={<AddIcon />}>
              اجرای جدید
            </LinkButton>
          </>
        }
      />
      <Card>
        <FilterTabs
          label="وضعیت اجرا"
          tabs={TABS.map((t) => ({
            href: t.value ? `${RUNS_HREF}?status=${t.value}` : RUNS_HREF,
            label: t.label,
            count: t.value ? all.filter((r) => r.status === t.value).length : all.length,
            active: active === t.value,
          }))}
        />
        <RunTable rows={rows} />
      </Card>
    </>
  );
}
