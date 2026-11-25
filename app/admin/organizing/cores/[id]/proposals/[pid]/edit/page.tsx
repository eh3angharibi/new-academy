import { CORES_HREF } from "@/modules/cores/kinds";
import { proposalItemPage } from "@/modules/cores/page-context";
import { memberOptions, programOptions } from "@/modules/cores/proposals";
import { ProposalForm } from "@/modules/cores/ui/program-forms";
import { decisionOptions } from "@/modules/governance-decisions/service";
import { OrganizingFormPage } from "@/modules/organizing/ui/frame";

export const metadata = { title: "ویرایش پیشنهاد هسته" };

export default async function EditProposalPage({
  params,
}: PageProps<"/admin/organizing/cores/[id]/proposals/[pid]/edit">) {
  const { id, pid } = await params;
  const { core, proposal } = await proposalItemPage(id, pid);
  const [members, programs, decisions] = await Promise.all([
    memberOptions(core.id),
    programOptions(core.id),
    decisionOptions(core.family.id),
  ]);
  return (
    <OrganizingFormPage
      title={`ویرایش «${proposal.title}»`}
      backHref={`${CORES_HREF}/${core.id}`}
      backLabel={core.title}
    >
      <ProposalForm
        coreId={core.id}
        item={proposal}
        members={members}
        programs={programs}
        decisions={decisions}
      />
    </OrganizingFormPage>
  );
}
