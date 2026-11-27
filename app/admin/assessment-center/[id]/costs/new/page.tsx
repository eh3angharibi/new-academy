import { Card, PageHeader } from "@/components/ui/layout";
import { CostForm } from "@/modules/assessment-finance/ui/cost-form";
import { costFormPage } from "@/modules/assessment-finance/ui/page-context";

export const metadata = { title: "ثبت هزینه‌ی کانون" };

export default async function NewCostPage({ params }: PageProps<"/admin/assessment-center/[id]/costs/new">) {
  const { center, contracts, candidates, defaultShareIds } = await costFormPage((await params).id);
  return (
    <>
      <PageHeader
        title={`ثبت هزینه برای «${center.title}»`}
        description="هزینه‌ی مستقیم یک فرد، یا هزینه‌ی مشترک کانون با روش تقسیم روشن بین افراد"
      />
      <Card>
        <CostForm centerId={center.id} contracts={contracts} candidates={candidates} defaultShareIds={defaultShareIds} />
      </Card>
    </>
  );
}
