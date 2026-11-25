import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { jobTitleOptions } from "@/modules/job-titles/service";
import { orgUnitOptions } from "@/modules/org-units/service";
import { POSITIONS_RULE } from "@/modules/positions/paths";
import { workPostService } from "@/modules/work-posts/service";
import { WorkPostForm } from "@/modules/work-posts/ui/work-post-form";

export default async function EditWorkPostPage({
  params,
}: PageProps<"/admin/positions/structure/posts/[id]/edit">) {
  const user = await requirePage(POSITIONS_RULE);
  const item = await workPostService.get(user, (await params).id);
  if (!item) notFound();
  const [units, titles] = await Promise.all([orgUnitOptions(), jobTitleOptions(item.jobTitleId)]);
  return (
    <>
      <PageHeader title={`ویرایش پست ${item.jobTitleName}`} description={item.orgUnitPath.join(" / ")} />
      <Card>
        <WorkPostForm item={item} units={units} titles={titles} />
      </Card>
    </>
  );
}
