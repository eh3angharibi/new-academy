import { TOOLS_HREF } from "@/modules/assessment-centers/kinds";
import { BankListPage } from "@/modules/assessment-centers/ui/bank-page";
import { acPage } from "@/modules/assessment-centers/ui/page-context";
import { assessmentToolService } from "@/modules/assessment-tools/service";
import { AssessmentToolTable } from "@/modules/assessment-tools/ui/tool-table";

export const metadata = { title: "بانک ابزار و تمرین" };

export default async function ToolsPage() {
  const user = await acPage();
  return (
    <BankListPage
      title="بانک ابزار و تمرین"
      description="مصاحبه، پرسشنامه، آزمون و تمرین‌های کانون (موردکاوی، کارتابل، بحث گروهی، …) با شایستگی‌هایی که می‌سنجند"
      newHref={`${TOOLS_HREF}/new`}
      newLabel="ابزار جدید"
    >
      <AssessmentToolTable rows={await assessmentToolService.list(user, new URLSearchParams())} />
    </BankListPage>
  );
}
