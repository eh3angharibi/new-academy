import { LinkButton } from "@/components/ui/button";
import { BackIcon } from "@/components/ui/icons";
import { Badge, Card, PageHeader } from "@/components/ui/layout";
import { logReportAccess } from "@/lib/audit";
import { toPersianDigits } from "@/lib/normalize";
import { organizingPage } from "@/modules/organizing/page-context";
import {
  PLACEMENTS,
  REPORT_HREF,
  REPORT_TITLE,
  SUCCESSION_HREF,
  SUCCESSION_TITLE,
} from "@/modules/succession/kinds";
import { holderPlacements } from "@/modules/succession/report";
import { HolderTable } from "@/modules/succession/ui/succession-tables";

export const metadata = { title: "وضعیت انتصاب دارندگان گواهینامه" };

/** Report for the policy council (DOMAIN 7-3, D-1019); every view is audited. */
export default async function HolderReportPage() {
  const user = await organizingPage();
  const { rows, summary } = await holderPlacements();
  await logReportAccess({
    actor: user,
    reportKey: "succession.holder_placements",
    action: "view",
    route: REPORT_HREF,
  });
  return (
    <>
      <PageHeader
        title={REPORT_TITLE}
        description="گزارش به شورای سیاست‌گذاری: دارندگان گواهینامه‌ی معتبر و جایگاه فعلی هر یک"
        actions={
          <LinkButton href={SUCCESSION_HREF} variant="outline" icon={<BackIcon />}>
            {SUCCESSION_TITLE}
          </LinkButton>
        }
      />
      <Card>
        <ul className="mb-4 flex flex-wrap gap-2 text-sm">
          <li>
            <Badge>کل دارندگان: {toPersianDigits(rows.length)}</Badge>
          </li>
          {PLACEMENTS.map((p) => (
            <li key={p.value}>
              <Badge tone={p.tone}>
                {p.label}: {toPersianDigits(summary[p.value])}
              </Badge>
            </li>
          ))}
        </ul>
        <HolderTable rows={rows} />
      </Card>
    </>
  );
}
