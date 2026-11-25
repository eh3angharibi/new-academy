import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/layout";
import { runItemPage } from "@/modules/learning-runs/ui/page-context";
import { LicensesForm } from "@/modules/learning-runs/ui/run-forms";

export const metadata = { title: "لایسنس‌های اسپات‌پلیر" };

export default async function LicensesPage({ params }: PageProps<"/admin/learning/runs/[id]/licenses">) {
  const { item } = await runItemPage((await params).id);
  if (!item.spotPlayer) notFound();
  return (
    <>
      <PageHeader
        title={`لایسنس‌های اسپات‌پلیر «${item.title}»`}
        description="لایسنس هر نفر جداگانه از ویرایش همان شرکت‌کننده هم قابل ثبت است"
      />
      <Card>
        <LicensesForm runId={item.id} />
      </Card>
    </>
  );
}
