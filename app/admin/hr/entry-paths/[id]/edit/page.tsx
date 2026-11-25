import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { EntryPathForm } from "@/modules/entry-paths/ui/entry-path-form";
import { entryPathFamilyOptions, entryPathItemPage } from "@/modules/entry-paths/ui/page-context";

export default async function EditEntryPathPage({ params }: PageProps<"/admin/hr/entry-paths/[id]/edit">) {
  const { item } = await entryPathItemPage((await params).id);
  return (
    <>
      <PageHeader title={`ویرایش نحوه‌ی ورود «${item.name}»`} />
      <Card>
        <CardTitle>مشخصات</CardTitle>
        <EntryPathForm item={item} families={await entryPathFamilyOptions(item.families)} />
      </Card>
    </>
  );
}
