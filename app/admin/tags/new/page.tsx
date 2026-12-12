import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { TAG_MANAGEMENT } from "@/modules/behavior-tags/access";
import { behaviorTagCategories } from "@/modules/behavior-tags/service";
import { BehaviorTagForm } from "@/modules/behavior-tags/ui/tag-form";

export const metadata = { title: "برچسب رفتاری جدید" };

export default async function NewBehaviorTagPage() {
  await requirePage(TAG_MANAGEMENT);
  return (
    <>
      <PageHeader title="برچسب رفتاری جدید" />
      <Card>
        <BehaviorTagForm categories={await behaviorTagCategories()} />
      </Card>
    </>
  );
}
