import { personOptions } from "@/modules/assignments/service";
import { CERTS_HREF, CERTS_TITLE } from "@/modules/certificates/kinds";
import { sourceOptions } from "@/modules/certificates/service";
import { CertificateForm } from "@/modules/certificates/ui/certificate-form";
import { decisionOptions } from "@/modules/governance-decisions/service";
import { jobFamilyOptions } from "@/modules/job-families/service";
import { organizingPage } from "@/modules/organizing/page-context";
import { OrganizingFormPage } from "@/modules/organizing/ui/frame";

export const metadata = { title: "گواهینامه‌ی جدید" };

export default async function NewCertificatePage() {
  await organizingPage();
  const [people, families, sources, decisions] = await Promise.all([
    personOptions(),
    jobFamilyOptions(),
    sourceOptions(),
    decisionOptions(),
  ]);
  return (
    <OrganizingFormPage title="گواهینامه‌ی جدید" backHref={CERTS_HREF} backLabel={CERTS_TITLE}>
      <CertificateForm people={people} families={families} sources={sources} decisions={decisions} />
    </OrganizingFormPage>
  );
}
