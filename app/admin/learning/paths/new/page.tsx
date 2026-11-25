import { Card, PageHeader } from "@/components/ui/layout";
import { jobFamilyOptions } from "@/modules/job-families/service";
import { learningPage } from "@/modules/learning-courses/ui/page-context";
import { courseOptionsForPaths } from "@/modules/learning-paths/service";
import { PathForm } from "@/modules/learning-paths/ui/path-form";

export const metadata = { title: "مسیر یادگیری جدید" };

export default async function NewPathPage() {
  await learningPage();
  const [families, courses] = await Promise.all([jobFamilyOptions(), courseOptionsForPaths()]);
  return (
    <>
      <PageHeader title="مسیر یادگیری جدید" description="دامنه (گروه شغلی و سطح) و دوره‌ها به ترتیب مراحل" />
      <Card>
        <PathForm families={families} courses={courses} />
      </Card>
    </>
  );
}
