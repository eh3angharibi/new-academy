import { DECISIONS_HREF, DECISIONS_TITLE } from "@/modules/governance-decisions/kinds";
import { DecisionForm } from "@/modules/governance-decisions/ui/decision-form";
import { jobFamilyOptions } from "@/modules/job-families/service";
import { organizingPage } from "@/modules/organizing/page-context";
import { OrganizingFormPage } from "@/modules/organizing/ui/frame";

export const metadata = { title: "مصوبه‌ی جدید" };

export default async function NewDecisionPage() {
  await organizingPage();
  return (
    <OrganizingFormPage title="مصوبه‌ی جدید" backHref={DECISIONS_HREF} backLabel={DECISIONS_TITLE}>
      <DecisionForm families={await jobFamilyOptions()} />
    </OrganizingFormPage>
  );
}
