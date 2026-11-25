import { Card, PageHeader } from "@/components/ui/layout";
import { learningPage } from "@/modules/learning-courses/ui/page-context";
import { runFormOptions } from "@/modules/learning-runs/ui/page-context";
import { RunForm } from "@/modules/learning-runs/ui/run-form";

export const metadata = { title: "اجرای جدید دوره" };

export default async function NewRunPage({ searchParams }: PageProps<"/admin/learning/runs/new">) {
  await learningPage();
  const { course, planItem } = await searchParams;
  return (
    <>
      <PageHeader
        title="اجرای جدید دوره"
        description="زمان، مکان، مدرس و ظرفیت یک نوبت از دوره؛ پس از ذخیره، جلسات و شرکت‌کنندگان را اضافه کنید"
      />
      <Card>
        <RunForm
          courseId={typeof course === "string" ? course : undefined}
          planItemId={typeof planItem === "string" ? planItem : undefined}
          {...await runFormOptions()}
        />
      </Card>
    </>
  );
}
