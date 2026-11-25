import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/layout";
import { learningPage } from "@/modules/learning-courses/ui/page-context";
import { courseOptionsForPaths } from "@/modules/learning-paths/service";
import { getPlanDto, getPlanItem } from "@/modules/learning-plans/service";
import { PlanItemForm } from "@/modules/learning-plans/ui/plan-forms";

export default async function EditPlanItemPage({
  params,
}: PageProps<"/admin/learning/plans/[id]/items/[itemId]/edit">) {
  await learningPage();
  const { id, itemId } = await params;
  const [plan, item] = await Promise.all([getPlanDto(id), getPlanItem(itemId)]);
  if (!plan || !item || item.planId !== plan.id || plan.status === "closed") notFound();
  return (
    <>
      <PageHeader title={`ردیف «${item.course.title}»`} description={plan.title} />
      <Card>
        <PlanItemForm planId={plan.id} item={item} courses={await courseOptionsForPaths([item.course.id])} />
      </Card>
    </>
  );
}
