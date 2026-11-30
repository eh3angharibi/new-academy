import { maxUploadBytes } from "@/lib/uploads";
import { OrganizingFormPage } from "@/modules/organizing/ui/frame";
import { CONTENT_HREF, CONTENT_TITLE } from "@/modules/shared-content/kinds";
import { audienceOptions, contentPage } from "@/modules/shared-content/page-context";
import { ContentForm } from "@/modules/shared-content/ui/content-form";

export const metadata = { title: "محتوای جدید" };

export default async function NewContentPage() {
  await contentPage();
  return (
    <OrganizingFormPage title="محتوای جدید (پیش‌نویس)" backHref={CONTENT_HREF} backLabel={CONTENT_TITLE}>
      <ContentForm options={await audienceOptions()} maxBytes={maxUploadBytes()} />
    </OrganizingFormPage>
  );
}
