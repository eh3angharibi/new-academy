import { Card, PageHeader } from "@/components/ui/layout";
import { isoDate, todayDate } from "@/lib/date-fa";
import { centerItemPage, reviewFormContext } from "@/modules/assessment-centers/ui/page-context";
import { ReviewForm } from "@/modules/center-reviews/ui/review-form";

export const metadata = { title: "فرم ارزیابی کیفیت کانون" };

export default async function NewReviewPage({
  params,
}: PageProps<"/admin/assessment-center/[id]/reviews/new">) {
  const { user, item } = await centerItemPage((await params).id);
  return (
    <>
      <PageHeader
        title={`ارزیابی کیفیت «${item.title}»`}
        description="نظر ناظر، ارزیاب‌ها یا شرکت‌کنندگان درباره‌ی برگزاری کانون، تمرین‌ها و ابزارها"
      />
      <Card>
        <ReviewForm
          centerId={item.id}
          today={isoDate(todayDate())!}
          {...await reviewFormContext(user, item)}
        />
      </Card>
    </>
  );
}
