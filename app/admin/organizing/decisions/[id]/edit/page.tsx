import { DECISIONS_HREF, DECISIONS_TITLE } from "@/modules/governance-decisions/kinds";
import { decisionService } from "@/modules/governance-decisions/service";
import { DecisionForm } from "@/modules/governance-decisions/ui/decision-form";
import { jobFamilyOptions } from "@/modules/job-families/service";
import { organizingItemPage } from "@/modules/organizing/page-context";
import { OrganizingFormPage } from "@/modules/organizing/ui/frame";

export const metadata = { title: "ویرایش مصوبه" };

export default async function EditDecisionPage({
  params,
}: PageProps<"/admin/organizing/decisions/[id]/edit">) {
  const { item } = await organizingItemPage(decisionService.get, (await params).id);
  return (
    <OrganizingFormPage
      title={`ویرایش مصوبه‌ی «${item.subject}»`}
      backHref={DECISIONS_HREF}
      backLabel={DECISIONS_TITLE}
    >
      <DecisionForm item={item} families={await jobFamilyOptions(item.family?.id)} />
    </OrganizingFormPage>
  );
}
