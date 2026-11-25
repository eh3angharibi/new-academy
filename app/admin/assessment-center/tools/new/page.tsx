import { BankFormPage } from "@/modules/assessment-centers/ui/bank-page";
import { acPage } from "@/modules/assessment-centers/ui/page-context";
import { competencyOptions } from "@/modules/assessment-tools/service";
import { AssessmentToolForm } from "@/modules/assessment-tools/ui/tool-form";

export const metadata = { title: "ابزار جدید" };

export default async function NewToolPage() {
  await acPage();
  return (
    <BankFormPage title="ابزار / تمرین جدید">
      <AssessmentToolForm competencies={await competencyOptions()} />
    </BankFormPage>
  );
}
