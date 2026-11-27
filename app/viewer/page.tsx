import { StatTile } from "@/components/charts/tiles";
import { LinkButton } from "@/components/ui/button";
import {
  AssessmentIcon,
  CertificateIcon,
  JobIcon,
  LearningIcon,
  MessageIcon,
  StarIcon,
} from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/layout";
import { can } from "@/lib/access";
import { formatDateFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { viewerPage } from "@/modules/viewer/context";
import { myHome } from "@/modules/viewer/home";
import {
  MY_FEEDBACK_HREF,
  MY_JOB_HREF,
  MY_LEARNING_HREF,
  MY_MESSAGES_HREF,
  MY_ORGANIZING_HREF,
  MY_REPORT_HREF,
} from "@/modules/viewer/hrefs";
import { NotLinked, StatusBadge } from "@/modules/viewer/ui/parts";

export const metadata = { title: "پنل شخصی" };

/** Home of the personal panel: a short summary of what exists for the person (D-1702). */
export default async function ViewerHomePage() {
  const { user, personId } = await viewerPage("viewer.panel");
  const h = await myHome(user.id, personId);
  const show = {
    report: can(user, "viewer.report_card"),
    learning: can(user, "viewer.learning"),
    organizing: can(user, "viewer.organizing"),
    contact: can(user, "viewer.contact"),
    feedback: can(user, "viewer.feedback"),
  };
  return (
    <>
      <PageHeader
        title={`${user.firstName} عزیز، خوش آمدید`}
        description="خلاصه‌ی وضعیت شما در مرکز رشد و توسعه"
        actions={
          show.feedback && (
            <LinkButton href={MY_FEEDBACK_HREF} variant="outline" icon={<StarIcon />}>
              نظر شما درباره‌ی سامانه
            </LinkButton>
          )
        }
      />
      {!personId ? (
        <NotLinked canContact={show.contact} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <StatTile
            label="سمت جاری"
            icon={JobIcon}
            href={MY_JOB_HREF}
            value={<span className="text-lg">{h.seat?.jobTitle ?? "سمت جاری ثبت نشده"}</span>}
            hint={h.seat?.levelLabel}
          />
          {show.report && (
            <StatTile
              label="آخرین کانون ارزیابی"
              icon={AssessmentIcon}
              href={MY_REPORT_HREF}
              value={
                <span className="text-lg">{h.assessment?.center ?? "هنوز در کانونی شرکت نکرده‌اید"}</span>
              }
              hint={
                h.assessment && (
                  <span className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge label={h.assessment.statusLabel} tone={h.assessment.statusTone} />
                    {h.assessment.finalizedAt && <>نهایی‌شده در {formatDateFa(h.assessment.finalizedAt)}</>}
                  </span>
                )
              }
            />
          )}
          {show.learning && (
            <StatTile
              label="دوره‌های جاری"
              icon={LearningIcon}
              href={MY_LEARNING_HREF}
              value={toPersianDigits(h.courses.open)}
              hint={
                h.courses.upcoming
                  ? `${toPersianDigits(h.courses.upcoming)} دوره‌ی پیش‌رو`
                  : "دوره‌ی پیش‌رویی ثبت نشده"
              }
            />
          )}
          {show.organizing && (
            <StatTile
              label="گواهینامه"
              icon={CertificateIcon}
              href={MY_ORGANIZING_HREF}
              value={<span className="text-lg">{h.certificate?.family ?? "گواهینامه‌ای صادر نشده"}</span>}
              hint={
                h.certificate && (
                  <span className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge label={h.certificate.stateLabel} tone={h.certificate.stateTone} />
                    {h.certificate.expiresAt && <>اعتبار تا {formatDateFa(h.certificate.expiresAt)}</>}
                  </span>
                )
              }
            />
          )}
          {show.contact && (
            <StatTile
              label="پاسخ‌های تازه‌ی مرکز"
              icon={MessageIcon}
              href={MY_MESSAGES_HREF}
              value={toPersianDigits(h.unreadReplies)}
              hint={h.unreadReplies ? "پیامی با پاسخ خوانده‌نشده دارید" : "پاسخ خوانده‌نشده‌ای ندارید"}
            />
          )}
        </div>
      )}
    </>
  );
}
