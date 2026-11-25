import { CRITERIA_HREF, SATISFACTORY_PERCENT } from "@/modules/assessment-centers/kinds";
import { BankListPage } from "@/modules/assessment-centers/ui/bank-page";
import { acPage } from "@/modules/assessment-centers/ui/page-context";
import { criterionService } from "@/modules/center-reviews/criteria-service";
import { CriterionTable } from "@/modules/center-reviews/ui/criterion-ui";
import { toPersianDigits } from "@/lib/normalize";

export const metadata = { title: "معیارهای کیفیت کانون" };

export default async function CriteriaPage() {
  const user = await acPage();
  return (
    <BankListPage
      title="معیارهای کیفیت کانون"
      description={`پرسش‌های فرم ارزیابی کیفیت هر کانون؛ کانون با کسب ${toPersianDigits(SATISFACTORY_PERCENT)}٪ سقف نمره «رضایت‌بخش» است`}
      newHref={`${CRITERIA_HREF}/new`}
      newLabel="معیار جدید"
    >
      <CriterionTable rows={await criterionService.list(user, new URLSearchParams())} />
    </BankListPage>
  );
}
