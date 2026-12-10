import { ShareBar, StatTile } from "@/components/charts/tiles";
import { StarIcon, UsersIcon } from "@/components/ui/icons";
import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { requirePage } from "@/lib/access";
import { logReportAccess } from "@/lib/audit";
import { formatNumberFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import {
  FEEDBACK_HREF,
  FEEDBACK_TITLE,
  processQuestions,
  questionKeys,
} from "@/modules/system-feedback/schema";
import { summarizeScores } from "@/modules/system-feedback/score-summary";
import { feedbackReport } from "@/modules/system-feedback/service";
import { FeedbackTable } from "@/modules/system-feedback/ui/feedback-table";

export const metadata = { title: FEEDBACK_TITLE };

/** Management report of the overall opinions (admin.system_feedback, report audit). */
export default async function SystemFeedbackPage() {
  const user = await requirePage({ permission: "admin.system_feedback" });
  const r = await feedbackReport();
  await logReportAccess({ actor: user, reportKey: "system_feedback", action: "view", route: FEEDBACK_HREF });
  return (
    <>
      <PageHeader
        title={FEEDBACK_TITLE}
        description="تجربه‌ی کلی کاربران از استفاده از سامانه (هر حساب یک نظر)"
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <StatTile label="تعداد نظرها" icon={UsersIcon} value={toPersianDigits(r.count)} />
        <StatTile
          label="میانگین امتیاز کلی به سامانه"
          icon={StarIcon}
          value={r.average === null ? "—" : `${formatNumberFa(r.average)} از ۵`}
        />
      </div>
      <Card className="mt-4">
        <CardTitle>توزیع امتیازها</CardTitle>
        <ShareBar
          empty="هنوز نظری ثبت نشده است."
          parts={r.distribution
            .map((value, i) => ({ key: String(i + 1), label: `${toPersianDigits(i + 1)} ستاره`, value }))
            .reverse()}
        />
      </Card>
      <section className="mt-4" aria-labelledby="service-ratings">
        <h2 id="service-ratings" className="mb-3 font-bold">
          میانگین امتیاز هر خدمت
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {questionKeys.map((key) => {
            const summary = summarizeScores(r.rows.map((row) => row.answers[key]));
            return (
              <StatTile
                key={key}
                label={processQuestions[key]}
                value={summary.label}
                hint={`${formatNumberFa(summary.count)} پاسخ`}
              />
            );
          })}
        </div>
      </section>
      <Card className="mt-4">
        <FeedbackTable rows={r.rows} />
      </Card>
    </>
  );
}
