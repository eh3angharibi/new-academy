import { Card, PageHeader } from "@/components/ui/layout";
import { competencyOptions, toolOptions } from "@/modules/assessment-tools/service";
import { ExercisesForm } from "@/modules/assessment-centers/ui/center-forms";
import { centerItemPage } from "@/modules/assessment-centers/ui/page-context";

export default async function CenterExercisesPage({
  params,
}: PageProps<"/admin/assessment-center/[id]/exercises">) {
  const { item } = await centerItemPage((await params).id);
  const [tools, competencies] = await Promise.all([
    toolOptions(item.exercises.map((e) => e.toolId)),
    competencyOptions(item.exercises.flatMap((e) => e.competencies.map((c) => c.id))),
  ]);
  return (
    <>
      <PageHeader
        title={`تمرین‌های «${item.title}»`}
        description="ابزارها از بانک ابزار؛ برای هر تمرین شایستگی‌هایی که در آن دیده می‌شود (ماتریس تمرین × شایستگی)"
      />
      <Card>
        <ExercisesForm item={item} tools={tools} competencies={competencies} />
      </Card>
    </>
  );
}
