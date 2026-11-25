import { Card, PageHeader } from "@/components/ui/layout";
import { CourseForm } from "@/modules/learning-courses/ui/course-form";
import { courseFormOptions, learningPage } from "@/modules/learning-courses/ui/page-context";

export const metadata = { title: "دوره‌ی جدید" };

export default async function NewCoursePage() {
  await learningPage();
  return (
    <>
      <PageHeader
        title="دوره‌ی جدید"
        description="مشخصات، مخاطب، شایستگی‌های هدف، معیارهای ارزشیابی و منابع دوره"
      />
      <Card>
        <CourseForm {...await courseFormOptions()} />
      </Card>
    </>
  );
}
