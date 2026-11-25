import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { jobFamilyOptions } from "@/modules/job-families/service";
import { jobTitleService } from "@/modules/job-titles/service";
import { JobTitleForm } from "@/modules/job-titles/ui/job-title-form";
import { POSITIONS_RULE } from "@/modules/positions/paths";

export default async function EditJobTitlePage({
  params,
}: PageProps<"/admin/positions/job-titles/[id]/edit">) {
  const user = await requirePage(POSITIONS_RULE);
  const item = await jobTitleService.get(user, (await params).id);
  if (!item) notFound();
  return (
    <>
      <PageHeader title={`ویرایش ${item.name}`} description={`${item.familyName} · ${item.levelLabel}`} />
      <Card>
        <JobTitleForm item={item} families={await jobFamilyOptions(item.familyId)} />
      </Card>
    </>
  );
}
