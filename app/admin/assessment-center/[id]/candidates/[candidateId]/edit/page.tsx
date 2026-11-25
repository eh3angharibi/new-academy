import { Card, PageHeader } from "@/components/ui/layout";
import { CandidateForm } from "@/modules/assessment-candidates/ui/candidate-form";
import { candidateFormOptions, candidateItemPage } from "@/modules/assessment-centers/ui/page-context";

export default async function EditCandidatePage({
  params,
}: PageProps<"/admin/assessment-center/[id]/candidates/[candidateId]/edit">) {
  const { id, candidateId } = await params;
  const { center, candidate } = await candidateItemPage(id, candidateId);
  return (
    <>
      <PageHeader title={`ویرایش «${candidate.person.fullName}»`} description={center.title} />
      <Card>
        <CandidateForm
          centerId={center.id}
          item={candidate}
          options={await candidateFormOptions(center, candidate.targetJobTitle.id)}
        />
      </Card>
    </>
  );
}
