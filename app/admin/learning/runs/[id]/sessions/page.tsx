import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/layout";
import { runItemPage } from "@/modules/learning-runs/ui/page-context";
import { SessionsForm } from "@/modules/learning-runs/ui/run-forms";

export const metadata = { title: "جلسات دوره" };

export default async function RunSessionsPage({ params }: PageProps<"/admin/learning/runs/[id]/sessions">) {
  const { item } = await runItemPage((await params).id);
  if (item.status === "finished") notFound();
  return (
    <>
      <PageHeader title={`جلسات «${item.title}»`} description={item.course.title} />
      <Card>
        <SessionsForm run={item} />
      </Card>
    </>
  );
}
