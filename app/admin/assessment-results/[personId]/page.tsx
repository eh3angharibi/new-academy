import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { buttonVariants, LinkButton } from "@/components/ui/button";
import { BackIcon, DownloadIcon, UserIcon } from "@/components/ui/icons";
import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { PrintButton } from "@/components/ui/print-button";
import { requirePage } from "@/lib/access";
import { logReportAccess } from "@/lib/audit";
import { formatDateFa } from "@/lib/date-fa";
import { PersonTags } from "@/modules/behavior-tags/ui/person-tags";
import { PEOPLE_HREF } from "@/modules/people/constants";
import { personService } from "@/modules/people/service";
import { PersonDetails } from "@/modules/people/ui/person-details";
import { REPORT_EXPORT_API, RESULTS_HREF, RESULTS_TITLE } from "@/modules/report-card/schema";
import { getReportCard } from "@/modules/report-card/service";
import { CompetencyCharts } from "@/modules/report-card/ui/competency-charts";
import { LearningPart, OrganizingPart } from "@/modules/report-card/ui/person-sections";
import { ProfileTable } from "@/modules/report-card/ui/profile-table";
import {
  AssessmentHistory,
  DetailedReports,
  Highlights,
  KpiTiles,
  Opinions,
  recommendationBadge,
} from "@/modules/report-card/ui/report-parts";

export const metadata = { title: "کارنامه" };

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <Card id={id} className="mt-4 scroll-mt-20 break-inside-avoid">
      <CardTitle>{title}</CardTitle>
      {children}
    </Card>
  );
}

/** Jump links to the sections of a long report card (screen only). */
const SECTIONS: [string, string][] = [
  ["person", "اطلاعات فرد"],
  ["behavior-tags", "برچسب‌های رفتاری"],
  ["charts", "مقایسه‌ی شایستگی‌ها"],
  ["profile", "نیم‌رخ"],
  ["assessments", "کانون‌ها"],
  ["detailed", "کارنامه به تفصیل"],
  ["learning", "آموزش و توسعه"],
  ["organizing", "ساماندهی و پایش"],
];

/** A person’s report card («کارنامه»): latest result, comparisons, profile, assessments, learning and organizing (D-813, D-816). */
export default async function ReportCardPage({ params }: PageProps<"/admin/assessment-results/[personId]">) {
  const user = await requirePage({ permission: "admin.assessment_center" });
  const { personId } = await params;
  const person = await personService.get(user, personId).catch(() => null);
  if (!person) notFound();
  const card = await getReportCard(person.id);
  await logReportAccess({ actor: user, reportKey: "report_card", action: "view", metadata: { personId } });
  const e = card.latest;
  return (
    <>
      <PageHeader
        title={`کارنامه‌ی ${person.fullName}`}
        description={
          e
            ? `آخرین نتیجه: ${e.center.title} · ${e.target}${e.finalizedAt ? ` · ${formatDateFa(e.finalizedAt)}` : ""}`
            : "هنوز نتیجه‌ی نهایی‌شده‌ای ندارد"
        }
        actions={
          <div className="no-print flex flex-wrap gap-2">
            <LinkButton href={RESULTS_HREF} variant="outline" icon={<BackIcon />}>
              {RESULTS_TITLE}
            </LinkButton>
            <LinkButton href={`${PEOPLE_HREF}/${person.id}`} variant="outline" icon={<UserIcon />}>
              پروفایل فرد
            </LinkButton>
            {e && (
              <a
                href={`${REPORT_EXPORT_API}/${person.id}/export`}
                className={buttonVariants({ variant: "outline" })}
              >
                <DownloadIcon />
                خروجی اکسل
              </a>
            )}
            <PrintButton />
          </div>
        }
      />

      {e && (
        <Card>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="mb-0">گزارش ارزیابی</CardTitle>
            <span className="flex flex-wrap items-center gap-2 text-sm">
              {recommendationBadge(e)}
              {e.gatePassed === false && <span className="text-danger">رد در شایستگی دروازه</span>}
            </span>
          </div>
          <div className="flex flex-col gap-4">
            <KpiTiles e={e} />
            <Highlights h={card.highlights} />
          </div>
        </Card>
      )}

      <nav aria-label="بخش‌های کارنامه" className="no-print mt-4 flex flex-wrap gap-1.5">
        {SECTIONS.filter(([id]) => e || !["charts", "profile"].includes(id)).map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            className="rounded-full border border-border bg-surface px-3 py-1 text-xs hover:bg-surface-muted"
          >
            {label}
          </a>
        ))}
      </nav>

      <Section id="person" title="اطلاعات فرد">
        <PersonDetails person={person} />
      </Section>
      <Section id="behavior-tags" title="برچسب‌های رفتاری">
        <PersonTags personId={person.id} sources={["assessment"]} />
      </Section>

      {e && (
        <>
          <section id="charts" className="mt-4 scroll-mt-20 flex flex-col gap-2">
            <h2 className="text-base font-bold">مقایسه‌ی شایستگی‌ها با میانگین افراد</h2>
            <p className="text-xs text-muted-foreground">
              {e.model ? `مدل شایستگی: ${e.model}. ` : ""}همه‌ی نمره‌ها از ۱۰۰ است؛ میانگین از نمره‌ی توافقی
              همه‌ی افرادی است که در همان شایستگی نتیجه‌ی نهایی‌شده دارند.
            </p>
            <CompetencyCharts rows={e.profile} />
          </section>
          <Section id="profile" title="نیم‌رخ شایستگی و کسری‌ها">
            <ProfileTable rows={e.profile} />
          </Section>
          <Section id="opinions" title="نظر خبرگان و جمع‌بندی">
            <Opinions e={e} />
          </Section>
        </>
      )}

      <Section id="assessments" title="سوابق کانون ارزیابی">
        <AssessmentHistory rows={card.assessments} />
      </Section>

      <Section id="detailed" title="کارنامه به تفصیل">
        <DetailedReports rows={card.assessments} />
      </Section>

      <Section id="learning" title="آموزش و توسعه">
        <LearningPart s={card.learning} />
      </Section>

      <Section id="organizing" title="ساماندهی و پایش">
        <OrganizingPart s={card.organizing} />
      </Section>
    </>
  );
}
