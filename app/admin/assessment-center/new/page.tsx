import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { CenterForm } from "@/modules/assessment-centers/ui/center-forms";
import { acPage, centerEntryPaths } from "@/modules/assessment-centers/ui/page-context";

export const metadata = { title: "کانون جدید" };

export default async function NewCenterPage() {
  await acPage();
  return (
    <>
      <PageHeader
        title="کانون جدید"
        description="پس از ذخیره، تیم ارزیابان، تمرین‌ها و شرکت‌کنندگان را در صفحه‌ی کانون تعیین کنید"
      />
      <Card>
        <CardTitle>مشخصات</CardTitle>
        <CenterForm entryPaths={await centerEntryPaths()} />
      </Card>
    </>
  );
}
