import { assessorUserOptions } from "@/modules/assessors/service";
import { AssessorForm } from "@/modules/assessors/ui/assessor-form";
import { personOptions } from "@/modules/assignments/service";
import { BankFormPage } from "@/modules/assessment-centers/ui/bank-page";
import { acPage } from "@/modules/assessment-centers/ui/page-context";

export const metadata = { title: "ارزیاب جدید" };

export default async function NewAssessorPage() {
  await acPage();
  const [users, people] = await Promise.all([assessorUserOptions(), personOptions()]);
  return (
    <BankFormPage title="ارزیاب جدید">
      <AssessorForm users={users} people={people} />
    </BankFormPage>
  );
}
