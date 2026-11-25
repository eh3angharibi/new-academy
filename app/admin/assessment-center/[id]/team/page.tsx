import { Card, PageHeader } from "@/components/ui/layout";
import { assessorOptions } from "@/modules/assessors/service";
import { TeamForm } from "@/modules/assessment-centers/ui/center-forms";
import { centerItemPage } from "@/modules/assessment-centers/ui/page-context";

export default async function CenterTeamPage({ params }: PageProps<"/admin/assessment-center/[id]/team">) {
  const { item } = await centerItemPage((await params).id);
  return (
    <>
      <PageHeader title={`تیم ارزیابان «${item.title}»`} description="اعضا از بانک ارزیابان انتخاب می‌شوند" />
      <Card>
        <TeamForm item={item} assessors={await assessorOptions(item.team.map((t) => t.assessorId))} />
      </Card>
    </>
  );
}
