import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/layout";
import { jobFamilyOptions } from "@/modules/job-families/service";
import { learningPage } from "@/modules/learning-courses/ui/page-context";
import { courseOptionsForPaths, getPathDto } from "@/modules/learning-paths/service";
import { PathForm } from "@/modules/learning-paths/ui/path-form";

export default async function EditPathPage({ params }: PageProps<"/admin/learning/paths/[id]/edit">) {
  await learningPage();
  const item = await getPathDto((await params).id);
  if (!item) notFound();
  const [families, courses] = await Promise.all([
    jobFamilyOptions(item.family?.id),
    courseOptionsForPaths(item.steps.map((s) => s.courseId)),
  ]);
  return (
    <>
      <PageHeader title={`ویرایش مسیر «${item.name}»`} />
      <Card>
        <PathForm item={item} families={families} courses={courses} />
      </Card>
    </>
  );
}
