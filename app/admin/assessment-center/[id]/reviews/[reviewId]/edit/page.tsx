import { Card, PageHeader } from "@/components/ui/layout";
import { isoDate, todayDate } from "@/lib/date-fa";
import { reviewFormContext, reviewItemPage } from "@/modules/assessment-centers/ui/page-context";
import { ReviewForm } from "@/modules/center-reviews/ui/review-form";

export default async function EditReviewPage({
  params,
}: PageProps<"/admin/assessment-center/[id]/reviews/[reviewId]/edit">) {
  const { id, reviewId } = await params;
  const { user, center, review } = await reviewItemPage(id, reviewId);
  return (
    <>
      <PageHeader title={`ویرایش فرم کیفیت «${review.respondent}»`} description={center.title} />
      <Card>
        <ReviewForm
          centerId={center.id}
          item={review}
          today={isoDate(todayDate())!}
          {...await reviewFormContext(user, center, review)}
        />
      </Card>
    </>
  );
}
