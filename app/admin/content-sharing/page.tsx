import { FilterTabs } from "@/components/ui/filter-tabs";
import { OrganizingListPage } from "@/modules/organizing/ui/frame";
import { CONTENT_HREF, CONTENT_STATUSES, CONTENT_TITLE } from "@/modules/shared-content/kinds";
import { contentPage } from "@/modules/shared-content/page-context";
import { contentService } from "@/modules/shared-content/service";
import { ContentTable } from "@/modules/shared-content/ui/content-table";

export const metadata = { title: "محتوا و انتشارات" };

export default async function ContentSharingPage({ searchParams }: PageProps<"/admin/content-sharing">) {
  const user = await contentPage();
  const raw = (await searchParams).status;
  const status = CONTENT_STATUSES.find((s) => s.value === raw)?.value ?? null;
  const all = await contentService.list(user, new URLSearchParams());
  return (
    <OrganizingListPage
      title={CONTENT_TITLE}
      description="نشریه، مجله، کتابچه، مقاله، گزارش و راهنما برای مخاطبان مشخص در پنل شخصی؛ ثبت به‌صورت پیش‌نویس، سپس انتشار"
      newHref={`${CONTENT_HREF}/new`}
      newLabel="محتوای جدید"
    >
      <FilterTabs
        label="وضعیت انتشار"
        tabs={[
          { href: CONTENT_HREF, label: "همه", count: all.length, active: !status },
          ...CONTENT_STATUSES.map((s) => ({
            href: `${CONTENT_HREF}?status=${s.value}`,
            label: s.label,
            count: all.filter((c) => c.status === s.value).length,
            active: status === s.value,
          })),
        ]}
      />
      <ContentTable rows={status ? all.filter((c) => c.status === status) : all} />
    </OrganizingListPage>
  );
}
