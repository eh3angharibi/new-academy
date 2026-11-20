import { EmptyState } from "@/components/ui/states";
import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";

export const metadata = { title: "پنل ارزیاب" };

export default async function DashboardPage() {
  const user = await requirePage({ permission: "assessor.panel" });
  return (
    <>
      <PageHeader title={`${user.firstName} عزیز، خوش آمدید`} description="پنل ارزیاب" />
      <Card>
        <EmptyState
          title="هنوز موردی برای نمایش وجود ندارد"
          description="برنامه‌های ارزیابی تخصیص‌یافته به شما در فاز ۷ این‌جا نمایش داده می‌شوند."
        />
      </Card>
    </>
  );
}
