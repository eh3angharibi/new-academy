import { Card, PageHeader } from "@/components/ui/layout";
import { EmptyState } from "@/components/ui/states";
import { requirePage } from "@/lib/access";
import { AppError } from "@/lib/errors";
import { assessorOfUser, myCandidates } from "@/modules/assessment-ratings/service";
import { MyCandidatesTable } from "@/modules/assessment-ratings/ui/my-candidates-table";

export const metadata = { title: "پنل ارزیاب" };

export default async function AssessorDashboardPage() {
  const user = await requirePage({ permission: "assessor.panel" });
  const assessorId = await assessorOfUser(user.id).catch((e) => {
    if (e instanceof AppError) return null;
    throw e;
  });
  return (
    <>
      <PageHeader
        title={`${user.firstName} عزیز، خوش آمدید`}
        description="افرادی که در کانون‌های ارزیابی برای سنجش به شما تخصیص داده شده‌اند"
      />
      <Card>
        {assessorId ? (
          <MyCandidatesTable rows={await myCandidates(assessorId)} />
        ) : (
          <EmptyState
            title="حساب شما به بانک ارزیابان وصل نیست"
            description="از کارشناس مرکز بخواهید در «بانک ارزیابان» حساب کاربری شما را به پرونده‌ی ارزیابی‌تان وصل کند."
          />
        )}
      </Card>
    </>
  );
}
