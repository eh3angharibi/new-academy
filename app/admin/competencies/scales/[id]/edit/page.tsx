import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { ratingScaleItemPage } from "@/modules/competencies/ui/page-context";
import { RatingScaleForm } from "@/modules/rating-scales/ui/scale-form";

export default async function EditRatingScalePage({
  params,
}: PageProps<"/admin/competencies/scales/[id]/edit">) {
  const { item } = await ratingScaleItemPage((await params).id);
  return (
    <>
      <PageHeader title={`ویرایش مقیاس «${item.name}»`} />
      <Card>
        <CardTitle>مشخصات</CardTitle>
        <RatingScaleForm item={item} />
      </Card>
    </>
  );
}
