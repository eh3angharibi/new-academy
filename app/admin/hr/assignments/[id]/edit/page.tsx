import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { assignmentService, personOptions } from "@/modules/assignments/service";
import { AssignmentForm } from "@/modules/assignments/ui/assignment-form";
import { entryPathOptions } from "@/modules/entry-paths/service";
import { orgUnitOptions } from "@/modules/org-units/service";

export default async function EditAssignmentPage({ params }: PageProps<"/admin/hr/assignments/[id]/edit">) {
  const user = await requirePage({ permission: "admin.hr_core" });
  const item = await assignmentService.get(user, (await params).id);
  if (!item) notFound();
  const [people, units, entryPaths] = await Promise.all([
    personOptions(),
    orgUnitOptions(),
    entryPathOptions([item.entryPathId]),
  ]);
  return (
    <>
      <PageHeader title={`ویرایش انتصاب ${item.personName}`} description={item.postLabel} />
      <Card>
        <AssignmentForm item={item} people={people} units={units} entryPaths={entryPaths} />
      </Card>
    </>
  );
}
