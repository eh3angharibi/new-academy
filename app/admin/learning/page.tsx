import Link from "next/link";
import type { ReactNode } from "react";
import { LinkButton } from "@/components/ui/button";
import { FilterTabs } from "@/components/ui/filter-tabs";
import {
  AddIcon,
  CalendarIcon,
  CourseIcon,
  EditIcon,
  LearningIcon,
  WarningIcon,
} from "@/components/ui/icons";
import { Badge, Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { formatNumberFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { COURSES_HREF } from "@/modules/learning-courses/kinds";
import { learningPage } from "@/modules/learning-courses/ui/page-context";
import {
  LEARNING_HREF,
  LEARNING_TITLE,
  PATHS_HREF,
  PLANS_HREF,
  currentJalaliYear,
} from "@/modules/learning-plans/kinds";
import { learningOverview, overviewYears } from "@/modules/learning-plans/overview";
import { HoldingsTable } from "@/modules/learning-plans/ui/holdings-table";
import {
  MetricCard,
  MixBar,
  PathsProgress,
  QuarterChart,
  StatTile,
} from "@/modules/learning-plans/ui/overview-parts";
import { RUNS_HREF, runStatusOf } from "@/modules/learning-runs/kinds";

export const metadata = { title: LEARNING_TITLE };

const fa = (n: number | null) => formatNumberFa(n);

function Section({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <Card className="mt-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <CardTitle className="mb-0">{title}</CardTitle>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </Card>
  );
}

export default async function LearningOverviewPage({ searchParams }: PageProps<"/admin/learning">) {
  await learningPage();
  const years = await overviewYears();
  const { year: raw } = await searchParams;
  const year = years.includes(Number(raw)) ? Number(raw) : currentJalaliYear();
  const o = await learningOverview(year);
  const elapsedPct = Math.round(o.elapsed * 100);
  return (
    <>
      <PageHeader
        title={LEARNING_TITLE}
        description="هدف‌گذاری سالانه، برنامه در برابر اجرا، سرانه و مشارکت هلدینگ‌ها، ترکیب یادگیری و پیشرفت مسیرها"
        actions={
          <>
            <LinkButton href={PATHS_HREF} variant="outline" icon={<LearningIcon />}>
              مسیرهای یادگیری
            </LinkButton>
            <LinkButton href={COURSES_HREF} variant="outline" icon={<CourseIcon />}>
              کاتالوگ دوره‌ها
            </LinkButton>
            <LinkButton href={RUNS_HREF} variant="outline" icon={<CalendarIcon />}>
              اجرای دوره‌ها
            </LinkButton>
          </>
        }
      />
      <FilterTabs
        label="سال"
        tabs={years.map((y) => ({
          href: `${LEARNING_HREF}?year=${y}`,
          label: toPersianDigits(y),
          active: y === year,
        }))}
      />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {o.plan ? (
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`${PLANS_HREF}/${o.plan.id}`}
                  className="text-base font-bold text-primary hover:underline"
                >
                  {o.plan.title}
                </Link>
                <Badge
                  tone={
                    o.plan.status === "approved"
                      ? "success"
                      : o.plan.status === "draft"
                        ? "warning"
                        : "neutral"
                  }
                >
                  {o.plan.statusLabel}
                </Badge>
              </div>
              <span className="text-xs text-muted-foreground">
                هدف سرانه {fa(o.plan.targetHoursPerPerson)} ساعت · مشارکت{" "}
                {fa(o.plan.targetParticipationPercent)}٪ · {fa(o.plan.totals.items)} ردیف دوره ·{" "}
                {fa(o.plan.totals.plannedRuns)} اجرا · {fa(o.plan.totals.plannedParticipants)} نفر
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm">
              <WarningIcon className="size-4 text-warning" aria-hidden />
              برای سال {toPersianDigits(year)} برنامه‌ی آموزش تعریف نشده است؛ شاخص‌ها بدون هدف نمایش داده
              می‌شوند.
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {o.elapsed > 0 && o.elapsed < 1 && (
              <span className="text-xs text-muted-foreground">
                {toPersianDigits(elapsedPct)}٪ از سال گذشته؛ وضعیت رنگی به نسبت زمان سنجیده می‌شود
              </span>
            )}
            {o.plan ? (
              <LinkButton href={`${PLANS_HREF}/${o.plan.id}`} size="sm" icon={<EditIcon />}>
                برنامه‌ی سال
              </LinkButton>
            ) : (
              <LinkButton href={`${PLANS_HREF}/new?year=${year}`} size="sm" icon={<AddIcon />}>
                تدوین برنامه‌ی سال {toPersianDigits(year)}
              </LinkButton>
            )}
          </div>
        </div>
      </Card>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="نفر-ساعت آموزش"
          metric={o.manHours}
          unit="ساعت"
          hint="ساعت‌های ثبت‌شده‌ی اجراهای پایان‌یافته"
        />
        <MetricCard
          label="سرانه‌ی ساعت آموزش"
          metric={o.perPerson}
          unit="ساعت"
          hint={`جامعه‌ی هدف: ${fa(o.population.total)} نفر`}
        />
        <MetricCard
          label="درصد مشارکت"
          metric={o.participation}
          unit="٪"
          hint={`${fa(o.participation.people)} نفر دست‌کم در یک دوره`}
        />
        <MetricCard
          label="اجرای ردیف‌های برنامه"
          metric={o.items}
          unit="ردیف"
          hint="ردیف‌هایی که دست‌کم یک اجرا دارند"
        />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="اجراهای سال"
          value={fa(o.runs.live)}
          hint={`${fa(o.runs.finished)} پایان‌یافته · ${fa(o.runs.planned)} در برنامه · ${fa(o.runs.unplanned)} خارج از برنامه`}
        />
        <StatTile label="افراد قبول‌شده" value={fa(o.trained)} hint="دست‌کم یک دوره با موفقیت" />
        <StatTile
          label="نرخ قبولی / میانگین نمره"
          value={o.passRate === null ? "—" : `${fa(o.passRate)}٪`}
          hint={o.avgScore === null ? "هنوز نتیجه‌ای ثبت نشده" : `میانگین نمره ${fa(o.avgScore)}٪`}
        />
        <MetricCard label="هزینه در برابر بودجه" metric={o.budget} unit="ریال" invert />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="برنامه در برابر اجرا — فصل‌ها">
          <QuarterChart rows={o.quarters} />
        </Section>
        <Section title="ترکیب یادگیری (رسمی / تجربی / تعاملی / بازخوردی)">
          <MixBar rows={o.mix} />
          <p className="mt-3 text-xs text-muted-foreground">
            نظام‌نامه بر ابزارهای تجربی و تعاملی (کوچینگ، منتورینگ، پروژه) برای توسعه‌ی مهارت تأکید دارد؛ سهم
            کم آن‌ها یعنی تکیه‌ی بیش از حد بر کلاس.
          </p>
        </Section>
      </div>

      <Section title="هلدینگ‌ها در برابر هدف">
        <HoldingsTable rows={o.holdings} />
        {o.population.total > o.population.withSeat && (
          <p className="mt-2 text-xs text-muted-foreground">
            {fa(o.population.total - o.population.withSeat)} نفر از جامعه سمت جاری ندارند و در «بدون هلدینگ»
            شمرده می‌شوند؛ انتصاب‌ها را تکمیل کنید تا تفکیک هلدینگ دقیق شود.
          </p>
        )}
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section
          title="پیشرفت مسیرهای یادگیری"
          actions={
            <LinkButton href={PATHS_HREF} variant="outline" size="sm" icon={<LearningIcon />}>
              همه‌ی مسیرها
            </LinkButton>
          }
        >
          <PathsProgress rows={o.paths} />
        </Section>
        <Section title={`اجراهای خارج از برنامه (${fa(o.unplannedRuns.length)})`}>
          {o.unplannedRuns.length ? (
            <ul className="flex flex-col gap-1.5 text-sm">
              {o.unplannedRuns.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-2">
                  <Link href={`${RUNS_HREF}/${r.id}`} className="text-primary hover:underline">
                    {r.course} — {r.title}
                  </Link>
                  <Badge tone={runStatusOf(r.status).tone}>{runStatusOf(r.status).label}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">همه‌ی اجراهای این سال به ردیفی از برنامه وصل‌اند.</p>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            اجرای خارج از برنامه را از ویرایش همان اجرا به ردیف برنامه وصل کنید تا در «برنامه در برابر اجرا»
            حساب شود.
          </p>
        </Section>
      </div>
    </>
  );
}
