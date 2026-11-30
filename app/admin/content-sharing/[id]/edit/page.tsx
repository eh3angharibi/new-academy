import { maxUploadBytes } from "@/lib/uploads";
import { OrganizingFormPage } from "@/modules/organizing/ui/frame";
import { CONTENT_HREF } from "@/modules/shared-content/kinds";
import { audienceOptions, contentItemPage } from "@/modules/shared-content/page-context";
import { ContentForm } from "@/modules/shared-content/ui/content-form";

export const metadata = { title: "ویرایش محتوا" };

export default async function EditContentPage({ params }: PageProps<"/admin/content-sharing/[id]/edit">) {
  const { item } = await contentItemPage((await params).id);
  return (
    <OrganizingFormPage
      title={`ویرایش «${item.title}»`}
      backHref={`${CONTENT_HREF}/${item.id}`}
      backLabel="صفحه‌ی محتوا"
    >
      <ContentForm item={item} options={await audienceOptions()} maxBytes={maxUploadBytes()} />
    </OrganizingFormPage>
  );
}
