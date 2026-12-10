import { Card, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { formatDateTimeFa } from "@/lib/date-fa";
import { myFeedback } from "@/modules/system-feedback/service";
import { FeedbackForm } from "@/modules/system-feedback/ui/feedback-form";

export const metadata = { title: "نظر درباره‌ی سامانه" };

/** The account's overall opinion of the system (D-1707). */
export default async function MyFeedbackPage() {
  const user = await requirePage({ permission: "viewer.feedback" });
  const current = await myFeedback(user.id);
  return (
    <div className="mx-auto w-full max-w-6xl">
      <PageHeader
        title="نظر شما درباره‌ی سامانه"
        description="به سامانه امتیاز بدهید و تجربه‌ی خود از خدمات مرکز را با ما در میان بگذارید. نظر شما فقط برای مدیران مرکز قابل مشاهده است."
      />
      <Card>
        {current && (
          <p className="mb-4 text-sm text-muted-foreground">
            آخرین نظر شما در {formatDateTimeFa(current.updatedAt)} ثبت شده است؛ هر زمان بخواهید می‌توانید آن
            را تغییر دهید.
          </p>
        )}
        <FeedbackForm current={current} />
      </Card>
    </div>
  );
}
