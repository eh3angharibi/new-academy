import { notFound } from "next/navigation";
import { Badge, Card, DetailList } from "@/components/ui/layout";
import { APP_NAME } from "@/lib/brand";
import { formatDateFa } from "@/lib/date-fa";
import { CERT_NAME, certStateOf } from "@/modules/certificates/kinds";
import { publicCertificate } from "@/modules/certificates/public";

export const metadata = { title: "استعلام گواهینامه", robots: { index: false } };

/** Public page behind the certificate QR (signed link, D-1011): identity and validity only. */
export default async function VerifyCertificatePage({ params }: PageProps<"/verify/certificate/[token]">) {
  const c = await publicCertificate((await params).token);
  if (!c) notFound();
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-4 p-4">
      <p className="text-center text-sm text-muted-foreground">{APP_NAME}</p>
      <Card>
        <h1 className="mb-4 text-lg font-bold">استعلام {CERT_NAME}</h1>
        <DetailList
          items={[
            { label: "وضعیت", value: <Badge tone={certStateOf(c.state).tone}>{c.stateLabel}</Badge> },
            { label: "شماره", value: <span dir="ltr">{c.number}</span> },
            { label: "دارنده", value: c.holder },
            { label: "گروه شغلی", value: c.family },
            { label: "سطح مدیریتی", value: c.levelLabel },
            { label: "تاریخ صدور", value: formatDateFa(c.issuedAt) },
            { label: "اعتبار تا", value: formatDateFa(c.expiresAt) },
            { label: "تاریخ پایان", value: c.endedAt ? formatDateFa(c.endedAt) : null },
          ]}
        />
      </Card>
    </main>
  );
}
