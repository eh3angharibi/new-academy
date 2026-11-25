import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/layout";
import { learningPage } from "@/modules/learning-courses/ui/page-context";
import { courseOptionsForPaths } from "@/modules/learning-paths/service";
import { getPlanDto } from "@/modules/learning-plans/service";
import { PlanItemForm } from "@/modules/learning-plans/ui/plan-forms";

export const metadata = { title: "افزودن دوره به برنامه" };

export default async function NewPlanItemPage({ params }: PageProps<"/admin/learning/plans/[id]/items/new">) {
  await learningPage();
  const plan = await getPlanDto((await params).id);
  if (!plan || plan.status === "closed") notFound();
  return (
    <>
      <PageHeader title="افزودن دوره به برنامه" description={plan.title} />
      <Card>
        <PlanItemForm planId={plan.id} courses={await courseOptionsForPaths()} />
      </Card>
    </>
  );
}
