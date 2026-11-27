import { Card, PageHeader } from "@/components/ui/layout";
import { EmptyState } from "@/components/ui/states";
import { can } from "@/lib/access";
import { logReportAccess } from "@/lib/audit";
import { viewerPage } from "@/modules/viewer/context";
import { MY_REPORT_HREF } from "@/modules/viewer/hrefs";
import { myAssessments } from "@/modules/viewer/report-card";
import { AssessmentCard } from "@/modules/viewer/ui/assessment-card";
import { NotLinked } from "@/modules/viewer/ui/parts";

export const metadata = { title: "کارنامه‌ی من" };

/** The person's own assessment results — levels and feedback, no scores (D-1709). */
export default async function MyReportCardPage() {
  const { user, personId } = await viewerPage("viewer.report_card");
  const list = personId ? await myAssessments(personId) : [];
  if (personId) {
    await logReportAccess({
      actor: user,
      reportKey: "viewer.report_card",
      action: "view",
      route: MY_REPORT_HREF,
    });
  }
  return (
    <>
      <PageHeader
        title="کارنامه‌ی من"
        description="سطح شایستگی‌ها و بازخورد کانون‌های ارزیابی که در آن‌ها شرکت کرده‌اید"
      />
      {!personId ? (
        <NotLinked canContact={can(user, "viewer.contact")} />
      ) : !list.length ? (
        <Card>
          <EmptyState
            title="هنوز در کانون ارزیابی شرکت نکرده‌اید"
            description="پس از معرفی شما به یک کانون، وضعیت آن این‌جا نمایش داده می‌شود."
          />
        </Card>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            نمره‌های عددی، یادداشت‌های ارزیابان و بخش روان‌شناختی در این صفحه نمایش داده نمی‌شوند. برای جلسه‌ی
            بازخورد با مرکز تماس بگیرید.
          </p>
          {list.map((a) => (
            <AssessmentCard key={a.id} a={a} />
          ))}
        </>
      )}
    </>
  );
}
