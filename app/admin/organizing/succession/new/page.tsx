import { decisionOptions } from "@/modules/governance-decisions/service";
import { orgUnitOptions } from "@/modules/org-units/service";
import { organizingPage } from "@/modules/organizing/page-context";
import { OrganizingFormPage } from "@/modules/organizing/ui/frame";
import { SUCCESSION_HREF, SUCCESSION_TITLE } from "@/modules/succession/kinds";
import { targetPostOptions } from "@/modules/succession/service";
import { NeedForm } from "@/modules/succession/ui/succession-forms";

export const metadata = { title: "نیاز مدیریتی تازه" };

export default async function NewNeedPage() {
  await organizingPage();
  const [posts, units, decisions] = await Promise.all([
    targetPostOptions(),
    orgUnitOptions(),
    decisionOptions(),
  ]);
  return (
    <OrganizingFormPage title="نیاز مدیریتی تازه" backHref={SUCCESSION_HREF} backLabel={SUCCESSION_TITLE}>
      <NeedForm posts={posts} units={units} decisions={decisions} />
    </OrganizingFormPage>
  );
}
