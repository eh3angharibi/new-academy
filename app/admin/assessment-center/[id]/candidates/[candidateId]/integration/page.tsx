import Link from "next/link";
import { LinkButton } from "@/components/ui/button";
import { BackIcon, FileIcon } from "@/components/ui/icons";
import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { toPersianDigits } from "@/lib/normalize";
import { AC_HREF } from "@/modules/assessment-centers/kinds";
import { candidateItemPage } from "@/modules/assessment-centers/ui/page-context";
import { getDetailedReport } from "@/modules/assessment-ratings/detailed-report";
import { getIntegration } from "@/modules/assessment-ratings/integration";
import { DetailedReportForm } from "@/modules/assessment-ratings/ui/detailed-report-form";
import { maxUploadBytes } from "@/lib/uploads";
import { IntegrationForm, IntegrationResult } from "@/modules/assessment-ratings/ui/integration-form";
import { RESULTS_HREF } from "@/modules/report-card/schema";

export const metadata = { title: "جلسه‌ی یکپارچه‌سازی" };

export default async function IntegrationPage({
  params,
}: PageProps<"/admin/assessment-center/[id]/candidates/[candidateId]/integration">) {
  const { id, candidateId } = await params;
  const { center, candidate } = await candidateItemPage(id, candidateId);
  const [view, detailed] = await Promise.all([getIntegration(candidate.id), getDetailedReport(candidate.id)]);
  const back = `${AC_HREF}/${center.id}`;
  const sheets = `${back}/candidates/${candidate.id}/ratings`;
  return (
    <>
      <PageHeader
        title={`یکپارچه‌سازی «${view.candidate.fullName}»`}
        description={`${center.title} · سمت هدف: ${view.candidate.target} · مدل: ${view.candidate.model ?? "بدون مدل تأییدشده"}`}
        actions={
          <>
            <LinkButton href={back} variant="outline" icon={<BackIcon />}>
              صفحه‌ی کانون
            </LinkButton>
            <LinkButton href={`${RESULTS_HREF}/${candidate.person.id}`} variant="outline" icon={<FileIcon />}>
              کارنامه
            </LinkButton>
          </>
        }
      />
      <Card>
        <CardTitle>ارزیابان این فرد</CardTitle>
        {view.assessors.length ? (
          <ul className="flex flex-wrap gap-2 text-sm">
            {view.assessors.map((a) => (
              <li key={a.id}>
                <Link
                  href={`${sheets}?assessor=${a.id}`}
                  className="inline-flex gap-1 rounded-lg border border-border px-3 py-1.5 hover:bg-surface-muted"
                >
                  {a.fullName}
                  <span className="tabular-nums text-muted-foreground">
                    ({toPersianDigits(a.filled)} از {toPersianDigits(a.cells)})
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            ارزیابی (بدون تعارض) به این فرد تخصیص داده نشده است.
          </p>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          با کلیک روی هر ارزیاب، برگه‌ی نمره‌ی او باز می‌شود (ثبت نمره از روی فرم کاغذی توسط کارشناس).
        </p>
      </Card>
      <Card className="mt-4">
        <CardTitle>{view.result.finalizedAt ? "نتیجه‌ی نهایی" : "نیم‌رخ شایستگی و نتیجه"}</CardTitle>
        {view.result.finalizedAt ? (
          <IntegrationResult view={view} />
        ) : (
          <IntegrationForm view={view} back={back} />
        )}
      </Card>
      <Card className="mt-4">
        <CardTitle>کارنامه‌ی تفصیلی</CardTitle>
        <p className="mb-3 text-xs text-muted-foreground">
          گزارش مکتوب کامل کانون برای این فرد (Word یا PDF). جدا از نمره‌ها ذخیره می‌شود و پس از نهایی‌سازی هم
          قابل بارگذاری یا جایگزینی است؛ در بخش «کارنامه به تفصیل» کارنامه‌ی فرد دانلود می‌شود.
        </p>
        <DetailedReportForm candidateId={candidate.id} file={detailed.file} maxBytes={maxUploadBytes()} />
      </Card>
    </>
  );
}
