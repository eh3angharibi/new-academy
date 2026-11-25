import { LinkButton } from "@/components/ui/button";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { BackIcon } from "@/components/ui/icons";
import { Card, PageHeader } from "@/components/ui/layout";
import { competenciesPage } from "@/modules/competencies/ui/page-context";
import { MODELS_HREF, MODELS_TITLE } from "@/modules/competency-models/rules";
import { CoverageTable } from "@/modules/competency-models/ui/coverage-table";
import { modelCoverage } from "@/modules/competency-models/workflow";
import { entryPathOptions } from "@/modules/entry-paths/service";

export const metadata = { title: "پوشش مدل‌های شایستگی" };

export default async function ModelCoveragePage({
  searchParams,
}: PageProps<"/admin/competencies/models/coverage">) {
  await competenciesPage();
  const { entryPath } = await searchParams;
  const paths = await entryPathOptions([], "assessment");
  const active = typeof entryPath === "string" && paths.some((p) => p.value === entryPath) ? entryPath : "";
  const rows = await modelCoverage(active || null);
  const href = `${MODELS_HREF}/coverage`;
  return (
    <>
      <PageHeader
        title="پوشش مدل‌های شایستگی"
        description="برای هر گروه شغلی و سطح، مدل تأییدشده‌ای که در کانون استفاده می‌شود؛ با انتخاب یک نحوه‌ی ورود، مدل‌های اختصاصی آن هم لحاظ می‌شوند"
        actions={
          <LinkButton href={MODELS_HREF} variant="outline" icon={<BackIcon />}>
            {MODELS_TITLE}
          </LinkButton>
        }
      />
      <Card>
        <FilterTabs
          label="نحوه‌ی ورود"
          tabs={[
            { href, label: "عمومی", active: !active },
            ...paths.map((p) => ({
              href: `${href}?entryPath=${p.value}`,
              label: p.label,
              active: active === p.value,
            })),
          ]}
        />
        <CoverageTable rows={rows} />
      </Card>
    </>
  );
}
