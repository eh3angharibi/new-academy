import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { RESULTS_TITLE } from "@/modules/report-card/schema";
import { finalizedResults } from "@/modules/report-card/service";
import { ResultsTable } from "@/modules/report-card/ui/results-table";

export const metadata = { title: RESULTS_TITLE };

export default async function AssessmentResultsPage() {
  await requirePage({ permission: "admin.assessment_center" });
  return (
    <>
      <PageHeader
        title={RESULTS_TITLE}
        description="نتایج نهایی‌شده‌ی کانون‌ها؛ از هر ردیف کارنامه‌ی کامل فرد باز می‌شود"
      />
      <Card>
        <ResultsTable rows={await finalizedResults()} />
      </Card>
    </>
  );
}
