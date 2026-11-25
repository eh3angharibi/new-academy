import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { orgUnitService } from "@/modules/org-units/service";
import { vocabularyOptions } from "@/modules/person-vocabulary/service";
import { OrgUnitForm } from "@/modules/org-units/ui/org-unit-form";
import { POSITIONS_RULE } from "@/modules/positions/paths";

export const metadata = { title: "واحد سازمانی جدید" };

export default async function NewOrgUnitPage({
  searchParams,
}: PageProps<"/admin/positions/structure/units/new">) {
  const user = await requirePage(POSITIONS_RULE);
  const { parent } = await searchParams;
  const units = await orgUnitService.list(user, new URLSearchParams());
  const parentId = typeof parent === "string" && units.some((u) => u.id === parent) ? parent : null;
  const provinces = await vocabularyOptions("province");
  const parentName = units.find((u) => u.id === parentId)?.name;
  return (
    <>
      <PageHeader
        title="واحد سازمانی جدید"
        description={parentName ? `زیرمجموعه‌ی «${parentName}»` : "واحد اصلی (ریشه‌ی درخت)"}
      />
      <Card>
        <OrgUnitForm units={units} parentId={parentId} provinces={provinces} />
      </Card>
    </>
  );
}
