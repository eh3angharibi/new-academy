import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { zId } from "@/lib/zod";
import { TAG_MANAGEMENT } from "@/modules/behavior-tags/access";
import { behaviorTagCategories, behaviorTagService } from "@/modules/behavior-tags/service";
import { BehaviorTagForm } from "@/modules/behavior-tags/ui/tag-form";

export const metadata = { title: "ویرایش برچسب رفتاری" };

export default async function EditBehaviorTagPage({ params }: PageProps<"/admin/tags/[id]/edit">) {
  const user = await requirePage(TAG_MANAGEMENT);
  const id = zId().safeParse((await params).id);
  if (!id.success) notFound();
  const tag = await behaviorTagService.get(user, id.data);
  if (!tag) notFound();
  return (
    <>
      <PageHeader title={`ویرایش برچسب «${tag.name}»`} />
      <Card>
        <BehaviorTagForm tag={tag} categories={await behaviorTagCategories()} />
      </Card>
    </>
  );
}
