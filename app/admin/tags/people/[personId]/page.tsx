import { notFound } from "next/navigation";
import { LinkButton } from "@/components/ui/button";
import { BackIcon } from "@/components/ui/icons";
import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { zId } from "@/lib/zod";
import { TAG_ACCESS } from "@/modules/behavior-tags/access";
import { TAGS_HREF } from "@/modules/behavior-tags/schema";
import { allowedTagSources } from "@/modules/behavior-tags/service";
import { PersonTags } from "@/modules/behavior-tags/ui/person-tags";
import { personService } from "@/modules/people/service";

export const metadata = { title: "برچسب‌های رفتاری فرد" };

export default async function PersonBehaviorTagsPage({ params }: PageProps<"/admin/tags/people/[personId]">) {
  const user = await requirePage(TAG_ACCESS);
  const id = zId().safeParse((await params).personId);
  if (!id.success) notFound();
  const person = await personService.get(user, id.data);
  if (!person) notFound();
  return (
    <>
      <PageHeader
        title={`برچسب‌های رفتاری «${person.fullName}»`}
        actions={
          <LinkButton href={TAGS_HREF} variant="outline" icon={<BackIcon />}>
            تگ‌ها و برچسب‌ها
          </LinkButton>
        }
      />
      <Card>
        <PersonTags personId={person.id} sources={allowedTagSources(user)} />
      </Card>
    </>
  );
}
