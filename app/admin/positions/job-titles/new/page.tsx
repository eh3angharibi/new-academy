import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { jobFamilyOptions } from "@/modules/job-families/service";
import { JobTitleForm } from "@/modules/job-titles/ui/job-title-form";
import { POSITIONS_RULE } from "@/modules/positions/paths";

export const metadata = { title: "عنوان شغلی جدید" };

export default async function NewJobTitlePage({
  searchParams,
}: PageProps<"/admin/positions/job-titles/new">) {
  await requirePage(POSITIONS_RULE);
  const { familyId } = await searchParams;
  const families = await jobFamilyOptions();
  const defaultFamilyId =
    typeof familyId === "string" && families.some((f) => f.value === familyId) ? familyId : undefined;
  return (
    <>
      <PageHeader title="عنوان شغلی جدید" />
      <Card>
        <JobTitleForm families={families} defaultFamilyId={defaultFamilyId} />
      </Card>
    </>
  );
}
