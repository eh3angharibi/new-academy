import { Card, PageHeader } from "@/components/ui/layout";
import { CostForm } from "@/modules/assessment-finance/ui/cost-form";
import { costFormPage } from "@/modules/assessment-finance/ui/page-context";

export default async function EditCostPage({ params }: PageProps<"/admin/assessment-center/[id]/costs/[costId]/edit">) {
  const { id, costId } = await params;
  const { center, cost, contracts, candidates, defaultShareIds } = await costFormPage(id, costId);
  return (
    <>
      <PageHeader title={`ویرایش هزینه‌ی «${cost!.title}»`} description={center.title} />
      <Card>
        <CostForm
          centerId={center.id}
          item={cost}
          contracts={contracts}
          candidates={candidates}
          defaultShareIds={defaultShareIds}
        />
      </Card>
    </>
  );
}
