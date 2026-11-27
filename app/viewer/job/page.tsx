import { Card, CardTitle, DetailList, PageHeader } from "@/components/ui/layout";
import { can } from "@/lib/access";
import { viewerPage } from "@/modules/viewer/context";
import { myJob } from "@/modules/viewer/job";
import { NotLinked, Section } from "@/modules/viewer/ui/parts";
import { SeatList } from "@/modules/viewer/ui/seat-list";

export const metadata = { title: "اطلاعات شغلی من" };

/** Read-only employment data and seats of the person's own record (D-1708). */
export default async function MyJobPage() {
  const { user, personId } = await viewerPage("viewer.panel");
  const job = personId ? await myJob(personId) : null;
  return (
    <>
      <PageHeader
        title="اطلاعات شغلی من"
        description="این اطلاعات را مرکز ثبت می‌کند؛ برای اصلاح آن با مرکز تماس بگیرید."
      />
      {!job ? (
        <NotLinked canContact={can(user, "viewer.contact")} />
      ) : (
        <>
          <Card>
            <CardTitle>اطلاعات پایه</CardTitle>
            <DetailList
              items={[
                { label: "نام و نام خانوادگی", value: job.fullName },
                { label: "وضعیت استخدام", value: job.employmentStatusLabel },
                { label: "نوع قرارداد", value: job.contractType },
                { label: "مقطع تحصیلی", value: job.educationLevel },
                { label: "رشته‌ی تحصیلی", value: job.fieldOfStudy },
              ]}
            />
          </Card>
          <Section title="سمت جاری" isEmpty={!job.current.length} empty="سمت جاری برای شما ثبت نشده است.">
            <SeatList seats={job.current} />
          </Section>
          <Section
            title="سوابق شغلی در مرکز"
            isEmpty={!job.history.length}
            empty="سابقه‌ی انتصاب دیگری برای شما ثبت نشده است."
          >
            <SeatList seats={job.history} />
          </Section>
        </>
      )}
    </>
  );
}
