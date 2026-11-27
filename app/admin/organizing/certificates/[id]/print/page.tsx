import { redirect } from "next/navigation";
import { LinkButton } from "@/components/ui/button";
import { BackIcon } from "@/components/ui/icons";
import { PrintButton } from "@/components/ui/print-button";
import { CERTS_HREF } from "@/modules/certificates/kinds";
import { verifyQr } from "@/modules/certificates/public";
import { certificateService } from "@/modules/certificates/service";
import { CertificateSheet } from "@/modules/certificates/ui/certificate-sheet";
import { organizingItemPage } from "@/modules/organizing/page-context";

export const metadata = { title: "چاپ گواهینامه" };

/** A4 landscape certificate with the signatures and a QR to the public inquiry page. */
export default async function PrintCertificatePage({
  params,
}: PageProps<"/admin/organizing/certificates/[id]/print">) {
  const { item: c } = await organizingItemPage(certificateService.get, (await params).id);
  const back = `${CERTS_HREF}/${c.id}`;
  if (c.status === "pending" || c.state === "revoked") redirect(back);
  const qr = await verifyQr(c.id);
  return (
    <>
      <div className="no-print mb-4 flex flex-wrap gap-2">
        <LinkButton href={back} variant="outline" icon={<BackIcon />}>
          پرونده‌ی گواهینامه
        </LinkButton>
        <PrintButton />
      </div>
      <CertificateSheet c={c} qr={qr} />
    </>
  );
}
