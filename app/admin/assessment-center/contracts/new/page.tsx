import { BankFormPage } from "@/modules/assessment-centers/ui/bank-page";
import { ContractForm } from "@/modules/assessment-finance/ui/contract-form";
import { contractFormOptions, financePage } from "@/modules/assessment-finance/ui/page-context";

export const metadata = { title: "قرارداد جدید" };

export default async function NewContractPage({ searchParams }: PageProps<"/admin/assessment-center/contracts/new">) {
  await financePage();
  const { centerId } = await searchParams;
  const options = await contractFormOptions();
  const preset = typeof centerId === "string" && options.centers.some((c) => c.value === centerId) ? centerId : undefined;
  return (
    <BankFormPage title="قرارداد جدید">
      <ContractForm {...options} presetCenterId={preset} />
    </BankFormPage>
  );
}
