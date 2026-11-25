import { DECISIONS_HREF, DECISIONS_TITLE } from "@/modules/governance-decisions/kinds";
import { decisionService } from "@/modules/governance-decisions/service";
import { DecisionTable } from "@/modules/governance-decisions/ui/decision-table";
import { organizingPage } from "@/modules/organizing/page-context";
import { OrganizingListPage } from "@/modules/organizing/ui/frame";

export const metadata = { title: "مصوبات ارکان" };

export default async function DecisionsPage() {
  const user = await organizingPage();
  return (
    <OrganizingListPage
      title={DECISIONS_TITLE}
      description="مصوبات شورای سیاست‌گذاری، کمیته‌های عالی فنی‌ـ‌تخصصی و رئیس مرکز؛ مبنای صدور و تغییر گواهینامه‌ها، پیشنهادهای هسته‌ها و تصمیم‌های پایش"
      newHref={`${DECISIONS_HREF}/new`}
      newLabel="مصوبه‌ی جدید"
    >
      <DecisionTable rows={await decisionService.list(user, new URLSearchParams())} />
    </OrganizingListPage>
  );
}
