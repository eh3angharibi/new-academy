import { EmptyState } from "@/components/ui/states";
import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";

export const metadata = { title: "پنل مشاهده‌گر" };

export default async function DashboardPage() {
  const user = await requirePage({ permission: "viewer.panel" });
  return (
    <>
      <PageHeader title={`${user.firstName} عزیز، خوش آمدید`} description="پنل مشاهده‌گر" />
      <Card>
        <EmptyState
          title="هنوز موردی برای نمایش وجود ندارد"
          description="داشبوردها و گزارش‌های مدیریتی در فاز ۱۱ این‌جا نمایش داده می‌شوند."
        />
      </Card>
    </>
  );
}
