import { LinkButton } from "@/components/ui/button";
import { AddIcon } from "@/components/ui/icons";
import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { hasAccess, requirePage } from "@/lib/access";
import { TAG_ACCESS, TAG_MANAGEMENT } from "@/modules/behavior-tags/access";
import { TAGS_HREF } from "@/modules/behavior-tags/schema";
import { behaviorTagService, tagPeopleOptions } from "@/modules/behavior-tags/service";
import { TagPersonPicker } from "@/modules/behavior-tags/ui/person-picker";
import { BehaviorTagTable } from "@/modules/behavior-tags/ui/tag-table";

export const metadata = { title: "تگ‌ها و برچسب‌ها" };

export default async function TagsPage() {
  const user = await requirePage(TAG_ACCESS);
  const [people, tags] = await Promise.all([
    tagPeopleOptions(),
    hasAccess(user, TAG_MANAGEMENT) ? behaviorTagService.list(user, new URLSearchParams()) : null,
  ]);
  return (
    <>
      <PageHeader
        title="تگ‌ها و برچسب‌ها"
        actions={
          tags && (
            <LinkButton href={`${TAGS_HREF}/new`} icon={<AddIcon />}>
              برچسب رفتاری جدید
            </LinkButton>
          )
        }
      />
      <Card>
        <CardTitle>برچسب‌های رفتاری افراد</CardTitle>
        <TagPersonPicker people={people} />
      </Card>
      {tags && (
        <Card className="mt-4">
          <CardTitle>برچسب‌های تعریف‌شده</CardTitle>
          <BehaviorTagTable tags={tags} />
        </Card>
      )}
    </>
  );
}
