import { LinkButton } from "@/components/ui/button";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { AddIcon, BackIcon, OrgIcon } from "@/components/ui/icons";
import { Card, PageHeader } from "@/components/ui/layout";
import { COMPETENCIES_HREF } from "@/modules/competencies/constants";
import { competenciesPage } from "@/modules/competencies/ui/page-context";
import { MODEL_STATUSES, MODELS_HREF, MODELS_TITLE } from "@/modules/competency-models/rules";
import { competencyModelService } from "@/modules/competency-models/service";
import { CompetencyModelTable } from "@/modules/competency-models/ui/model-table";

export const metadata = { title: MODELS_TITLE };

const TABS = [{ value: "", label: "همه" }, ...MODEL_STATUSES];

export default async function CompetencyModelsPage({
  searchParams,
}: PageProps<"/admin/competencies/models">) {
  const user = await competenciesPage();
  const { status } = await searchParams;
  const active = typeof status === "string" && TABS.some((t) => t.value === status) ? status : "";
  const all = await competencyModelService.list(user, new URLSearchParams());
  const rows = active ? all.filter((m) => m.status === active) : all;
  return (
    <>
      <PageHeader
        title={MODELS_TITLE}
        description="نمره‌ی مورد انتظار هر شایستگی برای گروه شغلی × سطح، با نسخه و تأیید؛ هر طرح/کانون می‌تواند مدل اختصاصی خودش را داشته باشد"
        actions={
          <>
            <LinkButton href={COMPETENCIES_HREF} variant="outline" icon={<BackIcon />}>
              شایستگی‌ها
            </LinkButton>
            <LinkButton href={`${MODELS_HREF}/coverage`} variant="outline" icon={<OrgIcon />}>
              پوشش گروه‌ها و سطوح
            </LinkButton>
            <LinkButton href={`${MODELS_HREF}/new`} icon={<AddIcon />}>
              مدل جدید
            </LinkButton>
          </>
        }
      />
      <Card>
        <FilterTabs
          label="وضعیت"
          tabs={TABS.map((t) => ({
            href: t.value ? `${MODELS_HREF}?status=${t.value}` : MODELS_HREF,
            label: t.label,
            count: t.value ? all.filter((m) => m.status === t.value).length : all.length,
            active: active === t.value,
          }))}
        />
        <CompetencyModelTable rows={rows} />
      </Card>
    </>
  );
}
