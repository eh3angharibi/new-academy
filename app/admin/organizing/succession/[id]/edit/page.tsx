import { decisionOptions } from "@/modules/governance-decisions/service";
import { orgUnitOptions } from "@/modules/org-units/service";
import { organizingItemPage } from "@/modules/organizing/page-context";
import { OrganizingFormPage } from "@/modules/organizing/ui/frame";
import { SUCCESSION_HREF } from "@/modules/succession/kinds";
import { needService, targetPostOptions } from "@/modules/succession/service";
import { NeedForm } from "@/modules/succession/ui/succession-forms";

export const metadata = { title: "ویرایش نیاز مدیریتی" };

export default async function EditNeedPage({ params }: PageProps<"/admin/organizing/succession/[id]/edit">) {
  const { item } = await organizingItemPage(needService.get, (await params).id);
  const [posts, units, decisions] = await Promise.all([
    targetPostOptions(item.post.id),
    orgUnitOptions(),
    decisionOptions(item.post.familyId),
  ]);
  return (
    <OrganizingFormPage
      title={`ویرایش نیاز «${item.post.title} — ${item.post.unit}»`}
      backHref={`${SUCCESSION_HREF}/${item.id}`}
      backLabel="تطبیق و نامزدها"
    >
      <NeedForm item={item} posts={posts} units={units} decisions={decisions} />
    </OrganizingFormPage>
  );
}
