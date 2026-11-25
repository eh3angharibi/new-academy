import { CORES_HREF, CORES_TITLE } from "@/modules/cores/kinds";
import { CoreForm } from "@/modules/cores/ui/core-forms";
import { jobFamilyOptions } from "@/modules/job-families/service";
import { organizingPage } from "@/modules/organizing/page-context";
import { OrganizingFormPage } from "@/modules/organizing/ui/frame";

export const metadata = { title: "هسته‌ی جدید" };

export default async function NewCorePage() {
  await organizingPage();
  return (
    <OrganizingFormPage title="هسته‌ی جدید" backHref={CORES_HREF} backLabel={CORES_TITLE}>
      <CoreForm families={await jobFamilyOptions()} />
    </OrganizingFormPage>
  );
}
