import { Card, PageHeader } from "@/components/ui/layout";
import { learningPage } from "@/modules/learning-courses/ui/page-context";
import { currentJalaliYear } from "@/modules/learning-plans/kinds";
import { PlanForm } from "@/modules/learning-plans/ui/plan-forms";
import { holdingOptions } from "@/modules/org-units/service";

export const metadata = { title: "برنامه‌ی سالانه‌ی جدید" };

export default async function NewPlanPage({ searchParams }: PageProps<"/admin/learning/plans/new">) {
  await learningPage();
  const { year } = await searchParams;
  const y = Number(year);
  return (
    <>
      <PageHeader
        title="برنامه‌ی سالانه‌ی جدید"
        description="هدف‌های کلان سال را تعیین کنید؛ پس از ذخیره، دوره‌ها را اضافه کنید یا از مسیرهای یادگیری بسازید"
      />
      <Card>
        <PlanForm
          year={y >= 1390 && y <= 1500 ? y : currentJalaliYear() + 1}
          holdings={await holdingOptions()}
        />
      </Card>
    </>
  );
}
