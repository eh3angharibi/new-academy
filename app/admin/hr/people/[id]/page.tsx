import { notFound } from "next/navigation";
import { DeleteButton } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { BackIcon, EditIcon, FileIcon, LinkIcon } from "@/components/ui/icons";
import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { can, requirePage } from "@/lib/access";
import { ASSIGNMENTS_HREF } from "@/modules/assignments/constants";
import { assignmentService } from "@/modules/assignments/service";
import { AssignmentTable } from "@/modules/assignments/ui/assignment-table";
import { PersonTags } from "@/modules/behavior-tags/ui/person-tags";
import { developmentNeeds } from "@/modules/development-plans/service";
import { DevelopmentNeeds } from "@/modules/development-plans/ui/development-needs";
import { PEOPLE_API, PEOPLE_HREF } from "@/modules/people/constants";
import { personAccount } from "@/modules/person-accounts/service";
import { AccountLink } from "@/modules/person-accounts/ui/account-link";
import { personService } from "@/modules/people/service";
import { PersonDetails } from "@/modules/people/ui/person-details";
import { personTimeline } from "@/modules/person-events/service";
import { Timeline } from "@/modules/person-events/ui/timeline";
import { RESULTS_HREF } from "@/modules/report-card/schema";

export default async function PersonShowPage({ params }: PageProps<"/admin/hr/people/[id]">) {
  const user = await requirePage({ permission: "admin.hr_core" });
  const person = await personService.get(user, (await params).id).catch(() => null);
  if (!person) notFound();
  const canSeeResults = can(user, "admin.assessment_center");
  // Gap-based recommendations and the IDP (8c): learning or assessment readers only (D-916).
  const canSeeNeeds = canSeeResults || can(user, "admin.learning_development");
  // The personal-panel account link is account management (D-1704).
  const canLinkAccount = can(user, "admin.users");
  const [history, events, needs, account] = await Promise.all([
    assignmentService.list(user, new URLSearchParams({ personId: person.id })),
    personTimeline(person.id, canSeeResults),
    canSeeNeeds ? developmentNeeds(person.id, user) : null,
    canLinkAccount ? personAccount(person.id) : null,
  ]);
  return (
    <>
      <PageHeader
        title={person.fullName}
        description="پروفایل فرد"
        actions={
          <>
            <LinkButton href={PEOPLE_HREF} variant="outline" icon={<BackIcon />}>
              فهرست افراد
            </LinkButton>
            {canSeeResults && (
              <LinkButton href={`${RESULTS_HREF}/${person.id}`} variant="outline" icon={<FileIcon />}>
                کارنامه
              </LinkButton>
            )}
            <LinkButton href={`${PEOPLE_HREF}/${person.id}/edit`} icon={<EditIcon />}>
              ویرایش
            </LinkButton>
            <DeleteButton
              url={`${PEOPLE_API}/${person.id}`}
              what={`«${person.fullName}»`}
              redirectTo={PEOPLE_HREF}
              size="md"
            />
          </>
        }
      />
      <Card>
        <PersonDetails person={person} />
      </Card>
      <Card className="mt-4">
        <CardTitle>برچسب‌های رفتاری</CardTitle>
        <PersonTags personId={person.id} sources={["hr"]} />
      </Card>
      <Card className="mt-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="mb-0">سوابق شغلی (اتصال به صندلی‌ها)</CardTitle>
          <LinkButton href={`${ASSIGNMENTS_HREF}/new?personId=${person.id}`} icon={<LinkIcon />}>
            انتصاب جدید
          </LinkButton>
        </div>
        <AssignmentTable rows={history} />
      </Card>
      {canLinkAccount && (
        <Card className="mt-4">
          <CardTitle>حساب کاربری پنل شخصی</CardTitle>
          <AccountLink personId={person.id} account={account} />
        </Card>
      )}
      {needs && (
        <Card className="mt-4">
          <CardTitle>گپ‌های نیازمند توسعه و دوره‌های پیشنهادی</CardTitle>
          <DevelopmentNeeds personId={person.id} data={needs} />
        </Card>
      )}
      <Card className="mt-4">
        <CardTitle>رویدادها در مرکز</CardTitle>
        <Timeline events={events} />
      </Card>
    </>
  );
}
