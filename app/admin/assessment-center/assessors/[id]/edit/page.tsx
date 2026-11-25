import { assessorUserOptions } from "@/modules/assessors/service";
import { AssessorForm } from "@/modules/assessors/ui/assessor-form";
import { personOptions } from "@/modules/assignments/service";
import { BankFormPage } from "@/modules/assessment-centers/ui/bank-page";
import { assessorItemPage } from "@/modules/assessment-centers/ui/page-context";

export default async function EditAssessorPage({
  params,
}: PageProps<"/admin/assessment-center/assessors/[id]/edit">) {
  const { item } = await assessorItemPage((await params).id);
  const [users, people] = await Promise.all([assessorUserOptions(item.user?.id), personOptions()]);
  return (
    <BankFormPage title={`ویرایش ارزیاب «${item.fullName}»`}>
      <AssessorForm item={item} users={users} people={people} />
    </BankFormPage>
  );
}
