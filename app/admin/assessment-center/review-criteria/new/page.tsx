import { BankFormPage } from "@/modules/assessment-centers/ui/bank-page";
import { acPage } from "@/modules/assessment-centers/ui/page-context";
import { CriterionForm } from "@/modules/center-reviews/ui/criterion-ui";

export const metadata = { title: "معیار جدید" };

export default async function NewCriterionPage() {
  await acPage();
  return (
    <BankFormPage title="معیار کیفیت جدید">
      <CriterionForm />
    </BankFormPage>
  );
}
