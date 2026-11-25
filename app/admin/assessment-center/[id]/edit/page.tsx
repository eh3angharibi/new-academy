import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { CenterForm } from "@/modules/assessment-centers/ui/center-forms";
import { centerEntryPaths, centerItemPage } from "@/modules/assessment-centers/ui/page-context";

export default async function EditCenterPage({ params }: PageProps<"/admin/assessment-center/[id]/edit">) {
  const { item } = await centerItemPage((await params).id);
  return (
    <>
      <PageHeader title={`ویرایش «${item.title}»`} />
      <Card>
        <CardTitle>مشخصات</CardTitle>
        <CenterForm item={item} entryPaths={await centerEntryPaths(item.entryPath.id)} />
      </Card>
    </>
  );
}
