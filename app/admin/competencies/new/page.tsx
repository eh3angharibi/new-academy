import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { CompetencyForm } from "@/modules/competencies/ui/competency-form";
import { competenciesPage } from "@/modules/competencies/ui/page-context";
import { ratingScaleOptions } from "@/modules/rating-scales/service";

export const metadata = { title: "شایستگی جدید" };

export default async function NewCompetencyPage() {
  await competenciesPage();
  return (
    <>
      <PageHeader
        title="شایستگی جدید"
        description="تعریف شایستگی، دسته، نحوه‌ی سنجش، مقیاس سطح‌بندی و شاخص‌های رفتاری"
      />
      <Card>
        <CardTitle>مشخصات</CardTitle>
        <CompetencyForm scales={await ratingScaleOptions()} />
      </Card>
    </>
  );
}
