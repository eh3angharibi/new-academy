import { redirect } from "next/navigation";
import { personOptions } from "@/modules/assignments/service";
import { CERTS_HREF } from "@/modules/certificates/kinds";
import { certificateService, sourceOptions } from "@/modules/certificates/service";
import { CertificateForm } from "@/modules/certificates/ui/certificate-form";
import { decisionOptions } from "@/modules/governance-decisions/service";
import { jobFamilyOptions } from "@/modules/job-families/service";
import { organizingItemPage } from "@/modules/organizing/page-context";
import { OrganizingFormPage } from "@/modules/organizing/ui/frame";

export const metadata = { title: "ویرایش گواهینامه" };

export default async function EditCertificatePage({
  params,
}: PageProps<"/admin/organizing/certificates/[id]/edit">) {
  const { item } = await organizingItemPage(certificateService.get, (await params).id);
  const back = `${CERTS_HREF}/${item.id}`;
  if (item.status !== "pending") redirect(back);
  const [people, families, sources, decisions] = await Promise.all([
    personOptions(),
    jobFamilyOptions(item.family.id),
    sourceOptions(item.candidate?.id),
    decisionOptions(item.family.id),
  ]);
  return (
    <OrganizingFormPage
      title={`ویرایش گواهینامه‌ی ${item.person.fullName}`}
      backHref={back}
      backLabel="پرونده‌ی گواهینامه"
    >
      <CertificateForm
        item={item}
        people={people}
        families={families}
        sources={sources}
        decisions={decisions}
      />
    </OrganizingFormPage>
  );
}
