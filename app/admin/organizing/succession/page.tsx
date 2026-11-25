import { LinkButton } from "@/components/ui/button";
import { FilterTabs } from "@/components/ui/filter-tabs";
import { FileIcon } from "@/components/ui/icons";
import { organizingPage } from "@/modules/organizing/page-context";
import { OrganizingListPage } from "@/modules/organizing/ui/frame";
import {
  OPEN_NEED_STATUSES,
  REPORT_HREF,
  REPORT_TITLE,
  SUCCESSION_HREF,
  SUCCESSION_TITLE,
} from "@/modules/succession/kinds";
import { needService } from "@/modules/succession/service";
import { NeedTable } from "@/modules/succession/ui/succession-tables";

export const metadata = { title: "جانشین‌پروری" };

export default async function SuccessionPage({ searchParams }: PageProps<"/admin/organizing/succession">) {
  const user = await organizingPage();
  const all = (await searchParams).all === "1";
  const needs = await needService.list(user, new URLSearchParams());
  const open = needs.filter((n) => OPEN_NEED_STATUSES.includes(n.status));
  return (
    <OrganizingListPage
      title={SUCCESSION_TITLE}
      description="نیاز مدیریتی روی سمت‌های هدف ← تطبیق با دارندگان گواهینامه‌ی معتبر ← معرفی و تصمیم؛ انتصاب نهایی خودکار نیست"
      newHref={`${SUCCESSION_HREF}/new`}
      newLabel="نیاز تازه"
      actions={
        <LinkButton href={REPORT_HREF} variant="outline" icon={<FileIcon />}>
          {REPORT_TITLE}
        </LinkButton>
      }
    >
      <FilterTabs
        label="وضعیت نیاز"
        tabs={[
          { href: SUCCESSION_HREF, label: "باز و در حال بررسی", count: open.length, active: !all },
          { href: `${SUCCESSION_HREF}?all=1`, label: "همه", count: needs.length, active: all },
        ]}
      />
      <NeedTable rows={all ? needs : open} />
    </OrganizingListPage>
  );
}
