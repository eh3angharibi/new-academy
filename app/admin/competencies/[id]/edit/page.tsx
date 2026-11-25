import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { CompetencyForm } from "@/modules/competencies/ui/competency-form";
import { competencyItemPage } from "@/modules/competencies/ui/page-context";
import { ratingScaleOptions } from "@/modules/rating-scales/service";

export default async function EditCompetencyPage({ params }: PageProps<"/admin/competencies/[id]/edit">) {
  const { item } = await competencyItemPage((await params).id);
  return (
    <>
      <PageHeader title={`ویرایش شایستگی «${item.name}»`} />
      <Card>
        <CardTitle>مشخصات</CardTitle>
        <CompetencyForm item={item} scales={await ratingScaleOptions(item.scaleId)} />
      </Card>
    </>
  );
}
