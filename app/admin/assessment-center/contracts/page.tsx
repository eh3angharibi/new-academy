import { contractService } from "@/modules/assessment-finance/contracts";
import { CONTRACTS_HREF } from "@/modules/assessment-finance/kinds";
import { ContractTable } from "@/modules/assessment-finance/ui/contract-table";
import { financePage } from "@/modules/assessment-finance/ui/page-context";
import { BankListPage } from "@/modules/assessment-centers/ui/bank-page";

export const metadata = { title: "قراردادهای کانون ارزیابی" };

export default async function ContractsPage() {
  const user = await financePage();
  return (
    <BankListPage
      title="قراردادهای کانون ارزیابی"
      description="قرارداد برگزاری کانون‌ها، طرف قرارداد، مبلغ و وضعیت، و سهم هر کانون تحت پوشش"
      newHref={`${CONTRACTS_HREF}/new`}
      newLabel="قرارداد جدید"
    >
      <ContractTable rows={await contractService.list(user, new URLSearchParams())} />
    </BankListPage>
  );
}
