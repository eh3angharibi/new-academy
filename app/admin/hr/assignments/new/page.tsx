import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { personOptions } from "@/modules/assignments/service";
import { AssignmentForm } from "@/modules/assignments/ui/assignment-form";
import { entryPathOptions } from "@/modules/entry-paths/service";
import { orgUnitOptions } from "@/modules/org-units/service";

export const metadata = { title: "انتصاب جدید" };

export default async function NewAssignmentPage({ searchParams }: PageProps<"/admin/hr/assignments/new">) {
  await requirePage({ permission: "admin.hr_core" });
  const { personId, unit } = await searchParams;
  const [people, units, entryPaths] = await Promise.all([
    personOptions(),
    orgUnitOptions(),
    entryPathOptions(),
  ]);
  const pick = (v: unknown, list: { value: string }[]) =>
    typeof v === "string" && list.some((o) => o.value === v) ? v : undefined;
  return (
    <>
      <PageHeader title="انتصاب جدید" description="نشاندن فرد روی یک صندلی (پست سازمانی)" />
      <Card>
        <AssignmentForm
          people={people}
          units={units}
          entryPaths={entryPaths}
          defaultPersonId={pick(personId, people)}
          defaultUnitId={pick(unit, units)}
        />
      </Card>
    </>
  );
}
