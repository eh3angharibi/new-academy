import { Card, PageHeader } from "@/components/ui/layout";
import { enrollmentItemPage } from "@/modules/learning-runs/ui/page-context";
import { EnrollmentForm } from "@/modules/learning-runs/ui/run-forms";

export default async function EditEnrollmentPage({
  params,
}: PageProps<"/admin/learning/runs/[id]/enrollments/[enrollmentId]/edit">) {
  const { id, enrollmentId } = await params;
  const { run, enrollment } = await enrollmentItemPage(id, enrollmentId);
  return (
    <>
      <PageHeader
        title={`ثبت‌نام ${enrollment.person.fullName}`}
        description={`${run.course.title} — ${run.title}`}
      />
      <Card>
        <EnrollmentForm run={run} item={enrollment} />
      </Card>
    </>
  );
}
