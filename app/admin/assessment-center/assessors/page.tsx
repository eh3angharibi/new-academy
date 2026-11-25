import { ASSESSORS_HREF } from "@/modules/assessment-centers/kinds";
import { BankListPage } from "@/modules/assessment-centers/ui/bank-page";
import { acPage } from "@/modules/assessment-centers/ui/page-context";
import { assessorService } from "@/modules/assessors/service";
import { AssessorTable } from "@/modules/assessors/ui/assessor-table";

export const metadata = { title: "بانک ارزیابان" };

export default async function AssessorsPage() {
  const user = await acPage();
  return (
    <BankListPage
      title="بانک ارزیابان"
      description="ارزیابان داخلی و خارجی، حوزه‌های ارزیابی، تأیید کارگروه روانشناسی و حساب پنل ارزیاب"
      newHref={`${ASSESSORS_HREF}/new`}
      newLabel="ارزیاب جدید"
    >
      <AssessorTable rows={await assessorService.list(user, new URLSearchParams())} />
    </BankListPage>
  );
}
