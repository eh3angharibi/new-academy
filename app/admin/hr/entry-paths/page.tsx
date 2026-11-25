import { LinkButton } from "@/components/ui/button";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { AddIcon } from "@/components/ui/icons";
import { Card, PageHeader } from "@/components/ui/layout";
import { ENTRY_PATHS_HREF, ENTRY_PATHS_TITLE } from "@/modules/entry-paths/constants";
import { ENTRY_KINDS } from "@/modules/entry-paths/kinds";
import { entryPathService } from "@/modules/entry-paths/service";
import { EntryPathTable } from "@/modules/entry-paths/ui/entry-path-table";
import { entryPathsPage } from "@/modules/entry-paths/ui/page-context";

export const metadata = { title: ENTRY_PATHS_TITLE };

const TABS = [{ value: "", label: "همه" }, ...ENTRY_KINDS];

export default async function EntryPathsPage({ searchParams }: PageProps<"/admin/hr/entry-paths">) {
  const user = await entryPathsPage();
  const { kind } = await searchParams;
  const active = typeof kind === "string" && TABS.some((t) => t.value === kind) ? kind : "";
  const all = await entryPathService.list(user, new URLSearchParams());
  const rows = active ? all.filter((p) => p.kind === active) : all;
  return (
    <>
      <PageHeader
        title={ENTRY_PATHS_TITLE}
        description="طرح‌ها و کانون‌هایی که افراد از آن‌ها وارد مرکز می‌شوند؛ مبنای جداسازی شایستگی‌ها، ابزارهای کانون، آموزش و گزارش‌ها"
        actions={
          <LinkButton href={`${ENTRY_PATHS_HREF}/new`} icon={<AddIcon />}>
            نحوه‌ی ورود جدید
          </LinkButton>
        }
      />
      <Card>
        <FilterTabs
          label="نوع ورود"
          tabs={TABS.map((t) => ({
            href: t.value ? `${ENTRY_PATHS_HREF}?kind=${t.value}` : ENTRY_PATHS_HREF,
            label: t.label,
            count: t.value ? all.filter((p) => p.kind === t.value).length : all.length,
            active: active === t.value,
          }))}
        />
        <EntryPathTable rows={rows} />
      </Card>
    </>
  );
}
