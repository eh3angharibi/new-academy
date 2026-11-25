import { CORES_HREF } from "@/modules/cores/kinds";
import { programItemPage } from "@/modules/cores/page-context";
import { ProgramForm } from "@/modules/cores/ui/program-forms";
import { OrganizingFormPage } from "@/modules/organizing/ui/frame";

export const metadata = { title: "ویرایش برنامه‌ی هسته" };

export default async function EditProgramPage({
  params,
}: PageProps<"/admin/organizing/cores/[id]/programs/[pid]/edit">) {
  const { id, pid } = await params;
  const { core, program } = await programItemPage(id, pid);
  return (
    <OrganizingFormPage
      title={`ویرایش «${program.title}»`}
      backHref={`${CORES_HREF}/${core.id}`}
      backLabel={core.title}
    >
      <ProgramForm coreId={core.id} item={program} />
    </OrganizingFormPage>
  );
}
