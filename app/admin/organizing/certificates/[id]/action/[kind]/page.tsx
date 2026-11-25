import { notFound, redirect } from "next/navigation";
import { CERT_ACTIONS, CERTS_HREF, certEventKindOf, type CertAction } from "@/modules/certificates/kinds";
import { allowedActions } from "@/modules/certificates/rules";
import { certificateService, sourceOptions } from "@/modules/certificates/service";
import { ActionForm } from "@/modules/certificates/ui/action-forms";
import { decisionOptions } from "@/modules/governance-decisions/service";
import { organizingItemPage } from "@/modules/organizing/page-context";
import { OrganizingFormPage } from "@/modules/organizing/ui/frame";

export const metadata = { title: "تغییر گواهینامه" };

const isAction = (k: string): k is CertAction => (CERT_ACTIONS as readonly string[]).includes(k);

export default async function CertificateActionPage({
  params,
}: PageProps<"/admin/organizing/certificates/[id]/action/[kind]">) {
  const { id, kind } = await params;
  if (!isAction(kind)) notFound();
  const { item } = await organizingItemPage(certificateService.get, id);
  const back = `${CERTS_HREF}/${item.id}`;
  if (!allowedActions(item.state, item.level).includes(kind)) redirect(back);
  const label = certEventKindOf(kind).label;
  const [decisions, sources] = await Promise.all([
    decisionOptions(item.family.id),
    kind === "upgraded" ? sourceOptions() : Promise.resolve([]),
  ]);
  return (
    <OrganizingFormPage
      title={`${label} گواهینامه‌ی ${item.number} — ${item.person.fullName}`}
      backHref={back}
      backLabel="پرونده‌ی گواهینامه"
    >
      <ActionForm
        cert={item}
        kind={kind}
        label={label}
        decisions={decisions}
        sources={sources.filter((s) => s.personId === item.person.id)}
      />
    </OrganizingFormPage>
  );
}
