import { CORES_HREF } from "@/modules/cores/kinds";
import { coreItemPage } from "@/modules/cores/page-context";
import { CoreForm } from "@/modules/cores/ui/core-forms";
import { jobFamilyOptions } from "@/modules/job-families/service";
import { OrganizingFormPage } from "@/modules/organizing/ui/frame";

export const metadata = { title: "ویرایش هسته" };

export default async function EditCorePage({ params }: PageProps<"/admin/organizing/cores/[id]/edit">) {
  const { item } = await coreItemPage((await params).id);
  return (
    <OrganizingFormPage
      title={`ویرایش «${item.title}»`}
      backHref={`${CORES_HREF}/${item.id}`}
      backLabel={item.title}
    >
      <CoreForm item={item} families={await jobFamilyOptions(item.family.id)} />
    </OrganizingFormPage>
  );
}
