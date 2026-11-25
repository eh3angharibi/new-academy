import { Card, PageHeader } from "@/components/ui/layout";
import { CourseForm } from "@/modules/learning-courses/ui/course-form";
import { courseFormOptions, courseItemPage } from "@/modules/learning-courses/ui/page-context";

export default async function EditCoursePage({ params }: PageProps<"/admin/learning/courses/[id]/edit">) {
  const { item } = await courseItemPage((await params).id);
  return (
    <>
      <PageHeader title={`ویرایش دوره‌ی «${item.title}»`} />
      <Card>
        <CourseForm item={item} {...await courseFormOptions(item)} />
      </Card>
    </>
  );
}
