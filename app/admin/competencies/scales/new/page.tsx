import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { competenciesPage } from "@/modules/competencies/ui/page-context";
import { RatingScaleForm } from "@/modules/rating-scales/ui/scale-form";

export const metadata = { title: "مقیاس جدید" };

export default async function NewRatingScalePage() {
  await competenciesPage();
  return (
    <>
      <PageHeader title="مقیاس جدید" description="سطوح مرتب برای ارزیابی کیفی و بازه‌ی نمره‌ی هر سطح" />
      <Card>
        <CardTitle>مشخصات</CardTitle>
        <RatingScaleForm />
      </Card>
    </>
  );
}
