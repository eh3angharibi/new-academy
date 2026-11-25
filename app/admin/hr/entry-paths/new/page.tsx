import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { EntryPathForm } from "@/modules/entry-paths/ui/entry-path-form";
import { entryPathFamilyOptions, entryPathsPage } from "@/modules/entry-paths/ui/page-context";

export const metadata = { title: "نحوه‌ی ورود جدید" };

export default async function NewEntryPathPage() {
  await entryPathsPage();
  return (
    <>
      <PageHeader
        title="نحوه‌ی ورود جدید"
        description="طرح، کانون یا دوره‌ای که افراد از آن وارد مرکز می‌شوند"
      />
      <Card>
        <CardTitle>مشخصات</CardTitle>
        <EntryPathForm families={await entryPathFamilyOptions()} />
      </Card>
    </>
  );
}
