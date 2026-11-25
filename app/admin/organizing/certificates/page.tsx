import { FilterTabs } from "@/components/ui/filter-tabs";
import { CERT_FILTERS, CERTS_HREF, CERTS_TITLE } from "@/modules/certificates/kinds";
import { certificateService, filterCertificates } from "@/modules/certificates/service";
import { CertificateTable } from "@/modules/certificates/ui/certificate-table";
import { organizingPage } from "@/modules/organizing/page-context";
import { OrganizingListPage } from "@/modules/organizing/ui/frame";

export const metadata = { title: "گواهینامه‌ها" };

export default async function CertificatesPage({
  searchParams,
}: PageProps<"/admin/organizing/certificates">) {
  const user = await organizingPage();
  const raw = (await searchParams).state;
  const state = CERT_FILTERS.find((f) => f.value === raw)?.value ?? "all";
  const all = await certificateService.list(user, new URLSearchParams());
  const tabs = CERT_FILTERS.map((f) => ({
    href: f.value === "all" ? CERTS_HREF : `${CERTS_HREF}?state=${f.value}`,
    label: f.label,
    count: filterCertificates(all, f.value).length,
    active: f.value === state,
  }));
  return (
    <OrganizingListPage
      title={CERTS_TITLE}
      description="صدور به ازای گروه شغلی و سطح مدیریتی با اعتبار سه‌ساله؛ تمدید، ارتقا، تنزل و ابطال با مصوبه"
      newHref={`${CERTS_HREF}/new`}
      newLabel="گواهینامه‌ی جدید"
    >
      <FilterTabs label="وضعیت گواهینامه" tabs={tabs} />
      <CertificateTable rows={filterCertificates(all, state)} />
    </OrganizingListPage>
  );
}
