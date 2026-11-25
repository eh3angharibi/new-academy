import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/layout";
import { runWithEnrollments } from "@/modules/learning-runs/ui/page-context";
import { ScoresGrid } from "@/modules/learning-runs/ui/run-grids";

export const metadata = { title: "ارزشیابی شرکت‌کنندگان" };

export default async function ScoresPage({ params }: PageProps<"/admin/learning/runs/[id]/scores">) {
  const { item, enrollments } = await runWithEnrollments((await params).id);
  if (item.status === "finished") notFound();
  return (
    <>
      <PageHeader
        title={`ارزشیابی «${item.title}»`}
        description={`${item.course.title} · نمره‌ی ۱ (خیلی ضعیف) تا ۵ (عالی) برای هر معیار`}
      />
      <Card>
        <ScoresGrid run={item} rows={enrollments} />
      </Card>
    </>
  );
}
