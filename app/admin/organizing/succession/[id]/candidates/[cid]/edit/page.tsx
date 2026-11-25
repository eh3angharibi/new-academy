import { notFound } from "next/navigation";
import { organizingItemPage } from "@/modules/organizing/page-context";
import { OrganizingFormPage } from "@/modules/organizing/ui/frame";
import { SUCCESSION_HREF } from "@/modules/succession/kinds";
import { assignmentOptions, getCandidate, needService } from "@/modules/succession/service";
import { CandidateForm } from "@/modules/succession/ui/succession-forms";

export const metadata = { title: "وضعیت نامزد جانشینی" };

export default async function EditCandidatePage({
  params,
}: PageProps<"/admin/organizing/succession/[id]/candidates/[cid]/edit">) {
  const { id, cid } = await params;
  const { item: need } = await organizingItemPage(needService.get, id);
  const candidate = await getCandidate(cid);
  if (!candidate || candidate.needId !== need.id) notFound();
  return (
    <OrganizingFormPage
      title={`${candidate.person.fullName} — ${need.post.title} (${need.post.unit})`}
      backHref={`${SUCCESSION_HREF}/${need.id}`}
      backLabel="تطبیق و نامزدها"
    >
      <CandidateForm item={candidate} assignments={await assignmentOptions(candidate.id)} />
    </OrganizingFormPage>
  );
}
