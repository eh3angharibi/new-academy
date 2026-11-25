import { Card, PageHeader } from "@/components/ui/layout";
import { CandidateForm } from "@/modules/assessment-candidates/ui/candidate-form";
import { candidateFormOptions, centerItemPage } from "@/modules/assessment-centers/ui/page-context";

export const metadata = { title: "معرفی شرکت‌کننده" };

export default async function NewCandidatePage({
  params,
}: PageProps<"/admin/assessment-center/[id]/candidates/new">) {
  const { item } = await centerItemPage((await params).id);
  return (
    <>
      <PageHeader
        title={`معرفی شرکت‌کننده به «${item.title}»`}
        description="مدل شایستگی از گروه شغلی و سطح سمت هدف و نحوه‌ی ورود کانون خودکار تعیین می‌شود"
      />
      <Card>
        <CandidateForm centerId={item.id} options={await candidateFormOptions(item)} />
      </Card>
    </>
  );
}
