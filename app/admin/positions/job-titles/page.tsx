import { LinkButton } from "@/components/ui/button";
import { AddIcon, BackIcon } from "@/components/ui/icons";
import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { jobFamilyService } from "@/modules/job-families/service";
import { jobTitleService } from "@/modules/job-titles/service";
import { JobTitleTable } from "@/modules/job-titles/ui/job-title-table";
import { POSITIONS_HREF, POSITIONS_RULE, TITLES_HREF } from "@/modules/positions/paths";

export const metadata = { title: "عناوین شغلی" };

export default async function JobTitlesPage({ searchParams }: PageProps<"/admin/positions/job-titles">) {
  const user = await requirePage(POSITIONS_RULE);
  const { familyId } = await searchParams;
  const family = typeof familyId === "string" ? await jobFamilyService.get(user, familyId) : null;
  const rows = await jobTitleService.list(user, new URLSearchParams(family ? { familyId: family.id } : {}));
  return (
    <>
      <PageHeader
        title={family ? `عناوین شغلی ${family.name}` : "عناوین شغلی"}
        description="کاتالوگ سراسری شغل‌ها؛ هر عنوان یک‌بار تعریف و در پست‌های همه‌ی واحدها استفاده می‌شود"
        actions={
          <>
            <LinkButton href={family ? TITLES_HREF : POSITIONS_HREF} variant="outline" icon={<BackIcon />}>
              {family ? "همه‌ی عناوین" : "مشخصات شغل"}
            </LinkButton>
            <LinkButton
              href={`${TITLES_HREF}/new${family ? `?familyId=${family.id}` : ""}`}
              icon={<AddIcon />}
            >
              عنوان شغلی جدید
            </LinkButton>
          </>
        }
      />
      <Card>
        <JobTitleTable rows={rows} />
      </Card>
    </>
  );
}
