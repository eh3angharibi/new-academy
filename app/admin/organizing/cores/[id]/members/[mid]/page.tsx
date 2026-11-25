import { CORES_HREF } from "@/modules/cores/kinds";
import { membershipItemPage } from "@/modules/cores/page-context";
import { MembershipForm } from "@/modules/cores/ui/core-forms";
import { OrganizingFormPage } from "@/modules/organizing/ui/frame";

export const metadata = { title: "عضویت در هسته" };

export default async function MembershipPage({
  params,
}: PageProps<"/admin/organizing/cores/[id]/members/[mid]">) {
  const { id, mid } = await params;
  const { core, membership } = await membershipItemPage(id, mid);
  return (
    <OrganizingFormPage
      title={`عضویت ${membership.person.fullName} در «${core.title}»`}
      backHref={`${CORES_HREF}/${core.id}`}
      backLabel={core.title}
    >
      <MembershipForm item={membership} />
    </OrganizingFormPage>
  );
}
