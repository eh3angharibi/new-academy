import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { jobTitleOptions } from "@/modules/job-titles/service";
import { orgUnitOptions } from "@/modules/org-units/service";
import { POSITIONS_RULE } from "@/modules/positions/paths";
import { WorkPostForm } from "@/modules/work-posts/ui/work-post-form";

export const metadata = { title: "پست جدید" };

export default async function NewWorkPostPage({
  searchParams,
}: PageProps<"/admin/positions/structure/posts/new">) {
  await requirePage(POSITIONS_RULE);
  const { unit } = await searchParams;
  const [units, titles] = await Promise.all([orgUnitOptions(), jobTitleOptions()]);
  const orgUnitId = typeof unit === "string" && units.some((u) => u.value === unit) ? unit : undefined;
  return (
    <>
      <PageHeader
        title="پست جدید"
        description={
          units.find((u) => u.value === orgUnitId)?.label ?? "عنوان شغل را در یک واحد سازمانی قرار دهید"
        }
      />
      <Card>
        <WorkPostForm orgUnitId={orgUnitId} units={units} titles={titles} />
      </Card>
    </>
  );
}
