import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/layout";
import { runFormOptions, runItemPage } from "@/modules/learning-runs/ui/page-context";
import { RunForm } from "@/modules/learning-runs/ui/run-form";

export default async function EditRunPage({ params }: PageProps<"/admin/learning/runs/[id]/edit">) {
  const { item } = await runItemPage((await params).id);
  if (item.status === "finished") notFound();
  return (
    <>
      <PageHeader title={`ویرایش اجرای «${item.title}»`} description={item.course.title} />
      <Card>
        <RunForm
          item={item}
          {...await runFormOptions({
            courseId: item.course.id,
            entryPathId: item.entryPath?.id,
            planItemId: item.planItem?.id,
          })}
        />
      </Card>
    </>
  );
}
