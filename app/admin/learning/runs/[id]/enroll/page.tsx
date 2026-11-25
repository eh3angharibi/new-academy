import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/layout";
import { OPEN_RUN_STATUSES } from "@/modules/learning-runs/kinds";
import { enrollOptions, runWithEnrollments } from "@/modules/learning-runs/ui/page-context";
import { EnrollForm } from "@/modules/learning-runs/ui/run-forms";
import { peopleText } from "@/modules/learning-runs/ui/run-parts";

export const metadata = { title: "ثبت‌نام در دوره" };

export default async function EnrollPage({ params }: PageProps<"/admin/learning/runs/[id]/enroll">) {
  const { item, enrollments } = await runWithEnrollments((await params).id);
  if (!OPEN_RUN_STATUSES.includes(item.status)) notFound();
  const people = await enrollOptions(enrollments.map((e) => e.person.id));
  return (
    <>
      <PageHeader
        title={`ثبت‌نام در «${item.title}»`}
        description={`${item.course.title} · ${peopleText(item)}`}
      />
      <Card>
        <EnrollForm runId={item.id} people={people} />
      </Card>
    </>
  );
}
