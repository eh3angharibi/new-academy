import Link from "next/link";
import type { ReactNode } from "react";
import { StatTile } from "@/components/charts/tiles";
import { Badge } from "@/components/ui/layout";
import { formatDateFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { CERTS_HREF } from "@/modules/certificates/kinds";
import { CORES_HREF } from "@/modules/cores/kinds";
import { COURSES_HREF } from "@/modules/learning-courses/kinds";
import { RUNS_HREF } from "@/modules/learning-runs/kinds";
import { SUCCESSION_HREF } from "@/modules/succession/kinds";
import type { LearningSection, OrganizingSection } from "../sections";

const fa = (n: number | null) => (n === null ? "—" : toPersianDigits(n));
const date = (d: string | null) => (d ? formatDateFa(d) : "—");

/** A small titled table; `rows` empty → the message. */
function SubTable({
  title,
  head,
  rows,
  empty,
}: {
  title: string;
  head: string[];
  rows: ReactNode[][];
  empty: string;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      {rows.length ? (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-surface-muted text-xs text-muted-foreground">
              <tr>
                {head.map((h) => (
                  <th key={h} className="p-2 text-start font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((cells, i) => (
                <tr key={i} className="border-t border-border tabular-nums">
                  {cells.map((c, j) => (
                    <td key={j} className="p-2">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{empty}</p>
      )}
    </section>
  );
}

const link = (href: string, text: string) => (
  <Link href={href} className="text-primary hover:underline">
    {text}
  </Link>
);

/** «آموزش و توسعه» of the report card (D-816). */
export function LearningPart({ s }: { s: LearningSection }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="دوره‌ها"
          value={toPersianDigits(s.totals.courses)}
          hint={`${toPersianDigits(s.totals.inProgress)} در جریان`}
        />
        <StatTile label="قبول‌شده" value={toPersianDigits(s.totals.passed)} />
        <StatTile label="ساعت آموزش" value={toPersianDigits(s.totals.hours)} />
        <StatTile
          label="میانگین نمره‌ی دوره‌ها"
          value={s.totals.averageAchieved === null ? "—" : `${toPersianDigits(s.totals.averageAchieved)}٪`}
          progress={s.totals.averageAchieved}
        />
      </div>
      <SubTable
        title="دوره‌های گذرانده و در جریان"
        head={["دوره", "اجرا", "نوع", "زمان", "حضور", "نمره", "ساعت", "وضعیت"]}
        rows={s.enrollments.map((e) => [
          e.courseTitle,
          link(`${RUNS_HREF}/${e.runId}`, e.runLabel),
          e.learningTypeLabel,
          e.startDate ? `${date(e.startDate)}${e.endDate ? ` تا ${date(e.endDate)}` : ""}` : "—",
          e.attendancePercent === null ? "—" : `${fa(e.attendancePercent)}٪`,
          e.achievedPercent === null ? "—" : `${fa(e.achievedPercent)}٪`,
          fa(e.earnedHours),
          <Badge key="s" tone={e.statusTone}>
            {e.statusLabel}
          </Badge>,
        ])}
        empty="هنوز در دوره‌ای ثبت‌نام نشده است."
      />
      <SubTable
        title="دوره‌های پیشنهادی برای کسری‌های شایستگی"
        head={["دوره", "نوع", "ساعت", "کسری‌هایی که پوشش می‌دهد"]}
        rows={s.suggestions.map((c) => [
          link(`${COURSES_HREF}/${c.courseId}`, c.title),
          c.learningTypeLabel,
          fa(c.hours),
          c.gaps.map((g) => `${g.name} (${toPersianDigits(g.gap)})`).join("، "),
        ])}
        empty="کسری شایستگی بدون دوره‌ی گذرانده‌نشده‌ای نیست (یا برای این کسری‌ها در کاتالوگ دوره‌ای تعریف نشده)."
      />
    </div>
  );
}

/** «ساماندهی و پایش» of the report card (D-816). */
export function OrganizingPart({ s }: { s: OrganizingSection }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="گواهینامه‌ی معتبر" value={toPersianDigits(s.totals.validCertificates)} />
        <StatTile label="حضور در برنامه‌های هسته" value={toPersianDigits(s.totals.programsAttended)} />
        <StatTile label="پیشنهادهای تأییدشده" value={toPersianDigits(s.totals.approvedProposals)} />
        <StatTile label="معرفی در جانشین‌پروری" value={toPersianDigits(s.totals.successions)} />
      </div>
      <SubTable
        title="گواهینامه‌های شایستگی‌های حرفه‌ای"
        head={["شماره", "گروه شغلی", "سطح", "صدور", "اعتبار تا", "وضعیت"]}
        rows={s.certificates.map((c) => [
          link(`${CERTS_HREF}/${c.id}`, c.number ?? "—"),
          c.family,
          c.levelLabel,
          date(c.issuedAt),
          date(c.expiresAt),
          <Badge key="s" tone={c.stateTone}>
            {c.stateLabel}
          </Badge>,
        ])}
        empty="گواهینامه‌ای ندارد."
      />
      <SubTable
        title="عضویت در هسته‌های تخصصی"
        head={["هسته", "از", "تا", "وضعیت"]}
        rows={s.memberships.map((m) => [
          link(CORES_HREF, m.core),
          date(m.joinedAt),
          date(m.endedAt),
          <Badge key="s" tone={m.statusTone}>
            {m.statusLabel}
          </Badge>,
        ])}
        empty="عضو هسته‌ای نیست."
      />
      <SubTable
        title="برنامه‌های هسته"
        head={["برنامه", "هسته", "نوع", "تاریخ", "ساعت", "حضور"]}
        rows={s.programs.map((p) => [
          p.title,
          p.core,
          p.kindLabel,
          date(p.heldOn),
          fa(p.hours),
          p.attendanceLabel,
        ])}
        empty="در برنامه‌ای دعوت نشده است."
      />
      <SubTable
        title="پیشنهادها و چالش‌های ثبت‌شده"
        head={["عنوان", "هسته", "نوع", "تاریخ", "وضعیت"]}
        rows={s.proposals.map((p) => [p.title, p.core, p.kindLabel, date(p.raisedOn), p.statusLabel])}
        empty="پیشنهادی ثبت نکرده است."
      />
      <SubTable
        title="جانشین‌پروری"
        head={["سمت", "امتیاز رتبه‌بندی", "تاریخ معرفی", "وضعیت"]}
        rows={s.successions.map((c) => [
          link(`${SUCCESSION_HREF}/${c.needId}`, c.seat),
          fa(c.rankScore),
          date(c.introducedAt),
          <Badge key="s" tone={c.statusTone}>
            {c.statusLabel}
          </Badge>,
        ])}
        empty="برای سمتی بررسی نشده است."
      />
    </div>
  );
}
