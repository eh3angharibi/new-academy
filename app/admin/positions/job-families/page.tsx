import { LinkButton } from "@/components/ui/button";
import { AddIcon, BackIcon } from "@/components/ui/icons";
import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { jobFamilyService } from "@/modules/job-families/service";
import { JobFamilyTable } from "@/modules/job-families/ui/job-family-table";
import { FAMILIES_HREF, POSITIONS_HREF, POSITIONS_RULE } from "@/modules/positions/paths";

export const metadata = { title: "گروه‌های شغلی" };

export default async function JobFamiliesPage() {
  const user = await requirePage(POSITIONS_RULE);
  const rows = await jobFamilyService.list(user, new URLSearchParams());
  return (
    <>
      <PageHeader
        title="گروه‌های شغلی"
        description="حرفه‌های هم‌ماهیت در کل بنیاد؛ محور شایستگی، گواهینامه و جانشین‌پروری"
        actions={
          <>
            <LinkButton href={POSITIONS_HREF} variant="outline" icon={<BackIcon />}>
              مشخصات شغل
            </LinkButton>
            <LinkButton href={`${FAMILIES_HREF}/new`} icon={<AddIcon />}>
              گروه شغلی جدید
            </LinkButton>
          </>
        }
      />
      <Card>
        <JobFamilyTable rows={rows} />
      </Card>
    </>
  );
}
