import { CORES_HREF, CORES_TITLE } from "@/modules/cores/kinds";
import { coreService } from "@/modules/cores/service";
import { CoreTable } from "@/modules/cores/ui/core-table";
import { organizingPage } from "@/modules/organizing/page-context";
import { OrganizingListPage } from "@/modules/organizing/ui/frame";

export const metadata = { title: "هسته‌های تخصصی" };

export default async function CoresPage() {
  const user = await organizingPage();
  return (
    <OrganizingListPage
      title={CORES_TITLE}
      description="شبکه‌ی دارندگان گواهینامه در هر گروه شغلی: عضویت خودکار، برنامه‌ها و حضور، پیشنهادها و تجربه‌ها"
      newHref={`${CORES_HREF}/new`}
      newLabel="هسته‌ی جدید"
    >
      <CoreTable rows={await coreService.list(user, new URLSearchParams())} />
    </OrganizingListPage>
  );
}
