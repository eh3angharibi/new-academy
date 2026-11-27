import { BankFormPage } from "@/modules/assessment-centers/ui/bank-page";
import { ContractForm } from "@/modules/assessment-finance/ui/contract-form";
import { contractFormOptions, contractItemPage } from "@/modules/assessment-finance/ui/page-context";

export default async function EditContractPage({ params }: PageProps<"/admin/assessment-center/contracts/[id]/edit">) {
  const { item } = await contractItemPage((await params).id);
  return (
    <BankFormPage title={`ویرایش قرارداد «${item.number}»`}>
      <ContractForm item={item} {...await contractFormOptions()} />
    </BankFormPage>
  );
}
