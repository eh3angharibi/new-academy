import { CORES_HREF } from "@/modules/cores/kinds";
import { coreItemPage } from "@/modules/cores/page-context";
import { memberOptions, programOptions } from "@/modules/cores/proposals";
import { ProposalForm } from "@/modules/cores/ui/program-forms";
import { decisionOptions } from "@/modules/governance-decisions/service";
import { OrganizingFormPage } from "@/modules/organizing/ui/frame";

export const metadata = { title: "ثبت پیشنهاد هسته" };

export default async function NewProposalPage({
  params,
}: PageProps<"/admin/organizing/cores/[id]/proposals/new">) {
  const { item: core } = await coreItemPage((await params).id);
  const [members, programs, decisions] = await Promise.all([
    memberOptions(core.id),
    programOptions(core.id),
    decisionOptions(core.family.id),
  ]);
  return (
    <OrganizingFormPage
      title={`پیشنهاد، چالش یا موضوع تازه — «${core.title}»`}
      backHref={`${CORES_HREF}/${core.id}`}
      backLabel={core.title}
    >
      <ProposalForm coreId={core.id} members={members} programs={programs} decisions={decisions} />
    </OrganizingFormPage>
  );
}
