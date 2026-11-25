import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/layout";
import { runWithEnrollments } from "@/modules/learning-runs/ui/page-context";
import { AttendanceGrid } from "@/modules/learning-runs/ui/run-grids";

export const metadata = { title: "حضور و غیاب" };

export default async function AttendancePage({ params }: PageProps<"/admin/learning/runs/[id]/attendance">) {
  const { item, enrollments } = await runWithEnrollments((await params).id);
  if (item.status === "finished" || !item.sessions.length) notFound();
  return (
    <>
      <PageHeader title={`حضور و غیاب «${item.title}»`} description={item.course.title} />
      <Card>
        <AttendanceGrid run={item} rows={enrollments} />
      </Card>
    </>
  );
}
