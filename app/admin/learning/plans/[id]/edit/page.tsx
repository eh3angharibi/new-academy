import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/layout";
import { learningPage } from "@/modules/learning-courses/ui/page-context";
import { getPlanDto } from "@/modules/learning-plans/service";
import { PlanForm } from "@/modules/learning-plans/ui/plan-forms";
import { holdingOptions } from "@/modules/org-units/service";

export default async function EditPlanPage({ params }: PageProps<"/admin/learning/plans/[id]/edit">) {
  await learningPage();
  const item = await getPlanDto((await params).id);
  if (!item) notFound();
  return (
    <>
      <PageHeader title={`ویرایش «${item.title}»`} />
      <Card>
        <PlanForm
          item={item}
          year={item.year}
          holdings={await holdingOptions(item.targets.map((t) => t.orgUnitId))}
        />
      </Card>
    </>
  );
}
