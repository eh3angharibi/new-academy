import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { jobFamilyService } from "@/modules/job-families/service";
import { JobFamilyForm } from "@/modules/job-families/ui/job-family-form";
import { POSITIONS_RULE } from "@/modules/positions/paths";

export default async function EditJobFamilyPage({
  params,
}: PageProps<"/admin/positions/job-families/[id]/edit">) {
  const user = await requirePage(POSITIONS_RULE);
  const item = await jobFamilyService.get(user, (await params).id);
  if (!item) notFound();
  return (
    <>
      <PageHeader title={`ویرایش ${item.name}`} />
      <Card>
        <JobFamilyForm item={item} />
      </Card>
    </>
  );
}
