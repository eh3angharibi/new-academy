import { BankFormPage } from "@/modules/assessment-centers/ui/bank-page";
import { toolItemPage } from "@/modules/assessment-centers/ui/page-context";
import { competencyOptions } from "@/modules/assessment-tools/service";
import { AssessmentToolForm } from "@/modules/assessment-tools/ui/tool-form";

export default async function EditToolPage({
  params,
}: PageProps<"/admin/assessment-center/tools/[id]/edit">) {
  const { item } = await toolItemPage((await params).id);
  return (
    <BankFormPage title={`ویرایش «${item.name}»`}>
      <AssessmentToolForm
        item={item}
        competencies={await competencyOptions(item.competencies.map((c) => c.id))}
      />
    </BankFormPage>
  );
}
