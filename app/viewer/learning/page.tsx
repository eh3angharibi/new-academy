import { ProgressTrack, StatTile } from "@/components/charts/tiles";
import { CourseIcon, LearningIcon } from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/layout";
import { can } from "@/lib/access";
import { formatNumberFa } from "@/lib/date-fa";
import { viewerPage } from "@/modules/viewer/context";
import { myLearning, type MyCourse } from "@/modules/viewer/learning";
import { CourseCard } from "@/modules/viewer/ui/course-card";
import { NotLinked, Section, StatusBadge } from "@/modules/viewer/ui/parts";

export const metadata = { title: "آموزش و توسعه‌ی من" };

const GROUPS: { when: MyCourse["when"]; title: string; empty: string }[] = [
  { when: "current", title: "دوره‌های جاری", empty: "دوره‌ی جاری ندارید." },
  { when: "upcoming", title: "دوره‌های پیش‌رو", empty: "دوره‌ی پیش‌رویی برای شما ثبت نشده است." },
  { when: "past", title: "دوره‌های گذشته", empty: "هنوز دوره‌ای را به پایان نرسانده‌اید." },
];

/** The person's own courses, licences, learning paths, IDP and fitting courses (D-1710). */
export default async function MyLearningPage() {
  const { user, personId } = await viewerPage("viewer.learning");
  if (!personId) {
    return (
      <>
        <PageHeader title="آموزش و توسعه‌ی من" />
        <NotLinked canContact={can(user, "viewer.contact")} />
      </>
    );
  }
  const l = await myLearning(personId);
  return (
    <>
      <PageHeader
        title="آموزش و توسعه‌ی من"
        description="دوره‌ها، مسیر یادگیری و برنامه‌ی توسعه‌ی فردی شما"
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label="دوره‌های در جریان" icon={LearningIcon} value={formatNumberFa(l.totals.open)} />
        <StatTile label="دوره‌های قبول‌شده" icon={CourseIcon} value={formatNumberFa(l.totals.passed)} />
        <StatTile label="ساعت آموزشی کسب‌شده" icon={CourseIcon} value={formatNumberFa(l.totals.hours)} />
      </div>

      {GROUPS.map((g) => {
        const list = l.courses.filter((c) => c.when === g.when);
        return (
          <Section key={g.when} title={g.title} isEmpty={!list.length} empty={g.empty}>
            <div className="grid gap-3 lg:grid-cols-2">
              {list.map((c) => (
                <CourseCard key={c.id} c={c} />
              ))}
            </div>
          </Section>
        );
      })}

      <Section
        title="مسیر یادگیری من"
        isEmpty={!l.paths.length}
        empty="مسیر یادگیری فعالی برای سمت جاری شما تعریف نشده است."
      >
        <ul className="flex flex-col gap-4">
          {l.paths.map((p) => (
            <li key={p.name} className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-medium">{p.name}</span>
                <span className="text-muted-foreground">
                  {formatNumberFa(p.requiredDone)} از {formatNumberFa(p.requiredTotal)} دوره‌ی الزامی ·{" "}
                  {p.currentStage === null ? "مسیر کامل شد" : `مرحله‌ی ${formatNumberFa(p.currentStage)}`}
                </span>
              </div>
              <ProgressTrack percent={p.percent} label={`پیشرفت ${p.name}`} />
              {!!p.next.length && (
                <p className="text-xs text-muted-foreground">قدم بعد: {p.next.join("، ")}</p>
              )}
            </li>
          ))}
        </ul>
      </Section>

      <Section
        title="برنامه‌ی توسعه‌ی فردی"
        isEmpty={!l.plan.length}
        empty="اقدام تأییدشده‌ای در برنامه‌ی توسعه‌ی شما ثبت نشده است."
      >
        <ul className="flex flex-col divide-y divide-border">
          {l.plan.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <span>
                <span className="font-medium">{i.competency}</span>
                <span className="text-muted-foreground">
                  {" · "}
                  {i.action}
                  {i.course && `: ${i.course}`}
                </span>
              </span>
              <StatusBadge label={i.statusLabel} tone={i.statusTone} />
            </li>
          ))}
        </ul>
      </Section>

      <Section
        title="دوره‌های پیشنهادی برای شما"
        isEmpty={!l.suggestions.length}
        empty="فعلاً دوره‌ی پیشنهادی برای شما وجود ندارد."
      >
        <ul className="flex flex-col divide-y divide-border">
          {l.suggestions.map((s) => (
            <li key={s.courseId} className="flex flex-col gap-0.5 py-2 text-sm">
              <span className="font-medium">
                {s.title}
                <span className="text-muted-foreground"> · {formatNumberFa(s.hours)} ساعت</span>
              </span>
              <span className="text-xs text-muted-foreground">برای توسعه‌ی: {s.competencies.join("، ")}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted-foreground">ثبت‌نام در دوره‌ها را مرکز انجام می‌دهد.</p>
      </Section>

      <Section title="راهنمای اسپات‌پلیر" isEmpty={false} empty="">
        <ol className="list-inside list-decimal space-y-1 text-sm">
          <li>
            برنامه‌ی اسپات‌پلیر را از سایت رسمی آن برای دستگاه خود (ویندوز، اندروید، iOS یا وب) نصب کنید.
          </li>
          <li>در کارت دوره، «نمایش لایسنس اسپات‌پلیر» را بزنید و کلید را کپی کنید.</li>
          <li>کلید را در برنامه وارد کنید یا از دکمه‌ی «پخش دوره در اسپات‌پلیر» استفاده کنید.</li>
          <li>لایسنس مخصوص شماست؛ آن را در اختیار دیگران نگذارید.</li>
        </ol>
      </Section>
    </>
  );
}
