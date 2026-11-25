import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { JobFamilyForm } from "@/modules/job-families/ui/job-family-form";
import { POSITIONS_RULE } from "@/modules/positions/paths";

export const metadata = { title: "گروه شغلی جدید" };

export default async function NewJobFamilyPage() {
  await requirePage(POSITIONS_RULE);
  return (
    <>
      <PageHeader title="گروه شغلی جدید" />
      <Card>
        <JobFamilyForm />
      </Card>
    </>
  );
}
