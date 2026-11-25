import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { competenciesPage } from "@/modules/competencies/ui/page-context";
import { CompetencyModelForm } from "@/modules/competency-models/ui/model-form";
import { modelFormOptions } from "@/modules/competency-models/ui/page-context";

export const metadata = { title: "مدل شایستگی جدید" };

export default async function NewCompetencyModelPage() {
  await competenciesPage();
  return (
    <>
      <PageHeader
        title="مدل شایستگی جدید"
        description="به‌صورت پیش‌نویس ذخیره می‌شود و پس از تأیید برای سنجش در کانون استفاده می‌شود"
      />
      <Card>
        <CardTitle>مشخصات</CardTitle>
        <CompetencyModelForm {...await modelFormOptions()} />
      </Card>
    </>
  );
}
