import { notFound } from "next/navigation";
import { LinkButton } from "@/components/ui/button";
import { BackIcon } from "@/components/ui/icons";
import { PrintButton } from "@/components/ui/print-button";
import { verifyQr } from "@/modules/certificates/public";
import { getCertificateDto } from "@/modules/certificates/service";
import { CertificateSheet } from "@/modules/certificates/ui/certificate-sheet";
import { viewerPage } from "@/modules/viewer/context";
import { MY_ORGANIZING_HREF } from "@/modules/viewer/hrefs";
import { myPrintableCertificate } from "@/modules/viewer/organizing";

export const metadata = { title: "چاپ گواهینامه" };

/** The person's own certificate (ownership checked in the query; anyone else's id is 404). */
export default async function MyCertificatePrintPage({
  params,
}: PageProps<"/viewer/organizing/certificates/[id]/print">) {
  const { personId } = await viewerPage("viewer.organizing");
  const id = personId ? await myPrintableCertificate(personId, (await params).id) : null;
  const c = id ? await getCertificateDto(id) : null;
  if (!c) notFound();
  const qr = await verifyQr(c.id);
  return (
    <>
      <div className="no-print mb-4 flex flex-wrap gap-2">
        <LinkButton href={MY_ORGANIZING_HREF} variant="outline" icon={<BackIcon />}>
          ساماندهی و پایش من
        </LinkButton>
        <PrintButton />
      </div>
      <CertificateSheet c={c} qr={qr} />
    </>
  );
}
