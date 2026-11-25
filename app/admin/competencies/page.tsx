import { LinkButton } from "@/components/ui/button";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { AddIcon, CompetencyIcon, SettingsIcon } from "@/components/ui/icons";
import { Card, PageHeader } from "@/components/ui/layout";
import { COMPETENCY_CATEGORIES } from "@/modules/competencies/categories";
import { COMPETENCIES_HREF, COMPETENCIES_TITLE } from "@/modules/competencies/constants";
import { competencyService } from "@/modules/competencies/service";
import { CompetencyTable } from "@/modules/competencies/ui/competency-table";
import { competenciesPage } from "@/modules/competencies/ui/page-context";
import { MODELS_HREF, MODELS_TITLE } from "@/modules/competency-models/rules";
import { RATING_SCALES_HREF } from "@/modules/rating-scales/constants";

export const metadata = { title: COMPETENCIES_TITLE };

const TABS = [{ value: "", label: "همه" }, ...COMPETENCY_CATEGORIES];

export default async function CompetenciesPage({ searchParams }: PageProps<"/admin/competencies">) {
  const user = await competenciesPage();
  const { category } = await searchParams;
  const active = typeof category === "string" && TABS.some((t) => t.value === category) ? category : "";
  const all = await competencyService.list(user, new URLSearchParams());
  const rows = active ? all.filter((c) => c.category === active) : all;
  return (
    <>
      <PageHeader
        title={COMPETENCIES_TITLE}
        description="کاتالوگ شایستگی‌های بنیاد با شاخص‌های رفتاری؛ سطح مورد انتظار هر گروه شغلی و سطح در مدل شایستگی تعیین می‌شود"
        actions={
          <>
            <LinkButton href={RATING_SCALES_HREF} variant="outline" icon={<SettingsIcon />}>
              مقیاس‌های سطح‌بندی
            </LinkButton>
            <LinkButton href={MODELS_HREF} variant="outline" icon={<CompetencyIcon />}>
              {MODELS_TITLE}
            </LinkButton>
            <LinkButton href={`${COMPETENCIES_HREF}/new`} icon={<AddIcon />}>
              شایستگی جدید
            </LinkButton>
          </>
        }
      />
      <Card>
        <FilterTabs
          label="دسته‌ی شایستگی"
          tabs={TABS.map((t) => ({
            href: t.value ? `${COMPETENCIES_HREF}?category=${t.value}` : COMPETENCIES_HREF,
            label: t.label,
            count: t.value ? all.filter((c) => c.category === t.value).length : all.length,
            active: active === t.value,
          }))}
        />
        <CompetencyTable rows={rows} />
      </Card>
    </>
  );
}
