import { CORES_HREF } from "@/modules/cores/kinds";
import { coreItemPage } from "@/modules/cores/page-context";
import { ProgramForm } from "@/modules/cores/ui/program-forms";
import { OrganizingFormPage } from "@/modules/organizing/ui/frame";

export const metadata = { title: "برنامه‌ی جدید هسته" };

export default async function NewProgramPage({
  params,
}: PageProps<"/admin/organizing/cores/[id]/programs/new">) {
  const { item: core } = await coreItemPage((await params).id);
  return (
    <OrganizingFormPage
      title={`برنامه‌ی جدید «${core.title}»`}
      backHref={`${CORES_HREF}/${core.id}`}
      backLabel={core.title}
    >
      <ProgramForm coreId={core.id} />
    </OrganizingFormPage>
  );
}
