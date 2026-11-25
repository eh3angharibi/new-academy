import Link from "next/link";
import type { ReactNode } from "react";
import { ChartFigure, ShareCard } from "@/components/charts/figure";
import { StatTile } from "@/components/charts/tiles";
import {
  AssessmentIcon,
  CertificateIcon,
  HistoryIcon,
  LearningIcon,
  UsersIcon,
  type IconType,
} from "@/components/ui/icons";
import { Card } from "@/components/ui/layout";
import { JALALI_MONTHS, formatDateFa, formatNumberFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { AC_HREF } from "@/modules/assessment-centers/kinds";
import { CERTS_HREF } from "@/modules/certificates/kinds";
import { LEARNING_HREF, PLANS_HREF } from "@/modules/learning-plans/kinds";
import { PEOPLE_HREF } from "@/modules/people/constants";
import { SUCCESSION_HREF } from "@/modules/succession/kinds";
import { assessmentSection } from "../assessment";
import { learningSection } from "../learning";
import { organizingSection, recentActivity } from "../organizing";
import { peopleSection, postsSection } from "../people";

const fa = (n: number | null) => formatNumberFa(n);
const months = [...JALALI_MONTHS];
/** Horizontal bars: enough height for every label. */
const barsHeight = (n: number) => Math.max(160, n * 30 + 40);

/** A titled block of dashboard cards. */
export function DashSection({
  title,
  icon: Icon,
  href,
  children,
}: {
  title: string;
  icon: IconType;
  href?: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-8">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-bold">
          <Icon className="size-5 text-primary" aria-hidden />
          {title}
        </h2>
        {href && (
          <Link href={href} className="text-xs text-primary hover:underline">
            ورود به بخش
          </Link>
        )}
      </div>
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">{children}</div>
    </section>
  );
}

/** Suspense fallback for a section. */
export function SectionSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <div className="mt-8 grid gap-4 lg:grid-cols-2 xl:grid-cols-3" aria-busy>
      {Array.from({ length: cards }, (_, i) => (
        <div key={i} className="h-72 animate-pulse rounded-xl border border-border bg-surface-muted" />
      ))}
    </div>
  );
}

export async function PeopleBlock({ posts }: { posts: boolean }) {
  const [p, ps] = await Promise.all([peopleSection(), posts ? postsSection() : null]);
  return (
    <DashSection title="هسته‌ی اصلی" icon={UsersIcon} href={PEOPLE_HREF}>
      <ChartFigure
        title="افراد به تفکیک هلدینگ"
        description="جامعه‌ی فعال (شاغل یا در مرخصی) بر اساس سمت جاری"
        type="bar"
        horizontal
        labels={p.byHolding.map((r) => r.label)}
        series={[{ label: "نفر", data: p.byHolding.map((r) => r.value) }]}
        unit="نفر"
        height={barsHeight(p.byHolding.length)}
      />
      <ChartFigure
        title="توزیع سنی"
        description={p.unknownAge ? `${fa(p.unknownAge)} نفر بدون سن ثبت‌شده` : undefined}
        type="bar"
        labels={p.ageBands.map((r) => r.label)}
        series={[{ label: "نفر", data: p.ageBands.map((r) => r.value) }]}
        unit="نفر"
      />
      {ps && (
        <ChartFigure
          title="پست‌ها به تفکیک سطح"
          description="ظرفیت پست‌های فعال در برابر صندلی‌های پر"
          href="/admin/positions/structure"
          type="bar"
          labels={ps.levels.map((l) => l.label)}
          series={[
            { label: "ظرفیت", data: ps.levels.map((l) => l.capacity), tone: "muted" },
            { label: "پر", data: ps.levels.map((l) => l.filled) },
          ]}
          unit="صندلی"
        />
      )}
      <ShareCard title="تحصیلات" parts={p.education} />
      <ShareCard title="جنسیت" parts={p.gender} />
      <ShareCard title="وضعیت استخدام" description="همه‌ی پرونده‌های فعال" parts={p.employment} />
    </DashSection>
  );
}

export async function AssessmentBlock({ year }: { year: number }) {
  const a = await assessmentSection(year);
  const y = toPersianDigits(year);
  return (
    <DashSection title="سنجش و ارزیابی" icon={AssessmentIcon} href={AC_HREF}>
      <ChartFigure
        title={`نتایج نهایی‌شده در ${y}`}
        description="تعداد ارزیابی‌شدگان در هر ماه"
        type="bar"
        labels={months}
        series={[{ label: "نفر", data: a.monthly }]}
        unit="نفر"
        empty={`در ${y} نتیجه‌ای نهایی نشده است.`}
      />
      <ChartFigure
        title="توزیع نمره‌ی نهایی"
        description="بازه‌های ده‌تایی از ۰ تا ۱۰۰"
        type="bar"
        labels={a.scoreBands.map((b) => b.label)}
        series={[{ label: "نفر", data: a.scoreBands.map((b) => b.value) }]}
        unit="نفر"
        empty={`در ${y} نمره‌ی نهایی ثبت نشده است.`}
      />
      <ChartFigure
        title="بیشترین شکاف شایستگی"
        description="میانگین فاصله‌ی نمره‌ی اجماع تا سطح مورد انتظار"
        type="bar"
        horizontal
        labels={a.gaps.map((g) => g.label)}
        series={[{ label: "شکاف", data: a.gaps.map((g) => g.value) }]}
        unit="نمره"
        height={barsHeight(a.gaps.length)}
        empty="شکافی ثبت نشده است."
      />
      <ShareCard title={`توصیه‌های جلسه‌ی یکپارچه‌سازی ${y}`} parts={a.recommendations} />
      <ShareCard title="کانون‌ها به تفکیک وضعیت" href={AC_HREF} parts={a.centers} />
    </DashSection>
  );
}

export async function LearningBlock({ year }: { year: number }) {
  const l = await learningSection(year);
  const y = toPersianDigits(year);
  const hasTarget = l.target.some((t) => t !== null);
  return (
    <DashSection title="آموزش و توسعه" icon={LearningIcon} href={`${LEARNING_HREF}?year=${year}`}>
      <ChartFigure
        title={`نفر-ساعت آموزش ${y} (تجمعی)`}
        description={hasTarget ? "در برابر مسیر خطی هدف سالانه" : "برنامه‌ی سال هدف ندارد"}
        type="line"
        labels={months}
        series={[
          { label: "تحقق‌یافته", data: l.cumulative },
          ...(hasTarget ? [{ label: "هدف", data: l.target, tone: "muted" as const, dashed: true }] : []),
        ]}
        unit="نفر-ساعت"
        empty={`در ${y} ساعتی تحقق نیافته است.`}
      />
      <ChartFigure
        title="سرانه‌ی ساعت آموزش هلدینگ‌ها"
        description={l.perPersonTarget !== null ? `هدف سرانه: ${fa(l.perPersonTarget)} ساعت` : undefined}
        type="bar"
        horizontal
        labels={l.holdings.map((h) => h.label)}
        series={[{ label: "سرانه", data: l.holdings.map((h) => h.value) }]}
        unit="ساعت"
        height={barsHeight(l.holdings.length)}
      />
      <ChartFigure
        title="اجرای دوره‌ها: برنامه در برابر اجرا"
        href={`${PLANS_HREF}`}
        type="bar"
        labels={l.quarters.map((q) => q.label)}
        series={[
          { label: "برنامه", data: l.quarters.map((q) => q.planned), tone: "muted" },
          { label: "اجرا", data: l.quarters.map((q) => q.actual) },
        ]}
        unit="اجرا"
        empty={`برای ${y} اجرایی برنامه‌ریزی نشده است.`}
      />
      <ShareCard title="ترکیب نوع یادگیری" description="سهم نفر-ساعت" parts={l.mix} />
    </DashSection>
  );
}

const LEVEL_LABELS = ["ارشد", "میانی", "پایه"];

export async function OrganizingBlock() {
  const o = await organizingSection();
  return (
    <DashSection title="ساماندهی و پایش" icon={CertificateIcon} href={CERTS_HREF}>
      <ChartFigure
        title="گواهینامه‌های معتبر به تفکیک گروه شغلی"
        description="تفکیک بر اساس سطح گواهینامه"
        href={CERTS_HREF}
        type="bar"
        horizontal
        stacked
        labels={o.byFamily.map((f) => f.label)}
        series={LEVEL_LABELS.map((label, i) => ({
          label,
          data: o.byFamily.map((f) => f.levels[i] ?? 0),
          tone: `chart-${i + 1}` as "chart-1" | "chart-2" | "chart-3",
        }))}
        unit="گواهینامه"
        height={barsHeight(o.byFamily.length)}
        empty="گواهینامه‌ی معتبری ثبت نشده است."
      />
      <ShareCard title="وضعیت گواهینامه‌ها" href={CERTS_HREF} parts={o.states} />
      <ShareCard title="نیازهای جانشینی" href={SUCCESSION_HREF} parts={o.needs} />
      <ShareCard title="پیشنهادهای هسته‌های تخصصی" parts={o.proposals} />
      <StatTile
        label="هسته‌های تخصصی فعال"
        href="/admin/organizing/cores"
        value={fa(o.cores.active)}
        hint={`${fa(o.cores.members)} عضو فعال`}
      />
    </DashSection>
  );
}

export async function ActivityBlock() {
  const rows = await recentActivity();
  return (
    <section className="mt-8">
      <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
        <HistoryIcon className="size-5 text-primary" aria-hidden />
        فعالیت‌های اخیر
      </h2>
      <Card>
        {rows.length ? (
          <ul className="divide-y divide-border text-sm">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs">{r.kind}</span>
                  <Link
                    href={`${PEOPLE_HREF}/${r.personId}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {r.person}
                  </Link>
                  <span className="text-muted-foreground">{r.title}</span>
                </span>
                <span className="text-xs tabular-nums text-muted-foreground">{formatDateFa(r.at)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">رویدادی ثبت نشده است.</p>
        )}
      </Card>
    </section>
  );
}
