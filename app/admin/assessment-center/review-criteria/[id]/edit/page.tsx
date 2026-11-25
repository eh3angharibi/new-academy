import { BankFormPage } from "@/modules/assessment-centers/ui/bank-page";
import { criterionItemPage } from "@/modules/assessment-centers/ui/page-context";
import { CriterionForm } from "@/modules/center-reviews/ui/criterion-ui";

export default async function EditCriterionPage({
  params,
}: PageProps<"/admin/assessment-center/review-criteria/[id]/edit">) {
  const { item } = await criterionItemPage((await params).id);
  return (
    <BankFormPage title={`ویرایش معیار «${item.title}»`}>
      <CriterionForm item={item} />
    </BankFormPage>
  );
}
