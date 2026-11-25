import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { orgUnitService } from "@/modules/org-units/service";
import { vocabularyOptions } from "@/modules/person-vocabulary/service";
import { OrgUnitForm } from "@/modules/org-units/ui/org-unit-form";
import { POSITIONS_RULE } from "@/modules/positions/paths";

export default async function EditOrgUnitPage({
  params,
}: PageProps<"/admin/positions/structure/units/[id]/edit">) {
  const user = await requirePage(POSITIONS_RULE);
  const { id } = await params;
  const units = await orgUnitService.list(user, new URLSearchParams());
  const item = units.find((u) => u.id === id);
  if (!item) notFound();
  return (
    <>
      <PageHeader title={`ویرایش ${item.name}`} description={item.kindLabel} />
      <Card>
        <OrgUnitForm
          units={units}
          item={item}
          provinces={await vocabularyOptions("province", [item.provinceId])}
        />
      </Card>
    </>
  );
}
