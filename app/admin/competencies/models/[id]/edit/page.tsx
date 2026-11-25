import { redirect } from "next/navigation";
import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { MODELS_HREF } from "@/modules/competency-models/rules";
import { CompetencyModelForm } from "@/modules/competency-models/ui/model-form";
import { modelFormOptions, modelItemPage } from "@/modules/competency-models/ui/page-context";
import { versionText } from "@/modules/competency-models/ui/model-parts";

export default async function EditCompetencyModelPage({
  params,
}: PageProps<"/admin/competencies/models/[id]/edit">) {
  const { item } = await modelItemPage((await params).id);
  // Approved / archived versions are frozen (D-804); their page offers «نسخه‌ی جدید».
  if (item.status !== "draft") redirect(`${MODELS_HREF}/${item.id}`);
  return (
    <>
      <PageHeader title={`ویرایش «${item.name}»`} description={`پیش‌نویس · ${versionText(item)}`} />
      <Card>
        <CardTitle>مشخصات</CardTitle>
        <CompetencyModelForm item={item} {...await modelFormOptions(item)} />
      </Card>
    </>
  );
}
