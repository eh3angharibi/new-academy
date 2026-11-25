import Link from "next/link";
import { Badge, DetailList } from "@/components/ui/layout";
import { formatDateFa, formatNumberFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import {
  COURSES_HREF,
  criterionSourceOf,
  deliveryModeOf,
  weightShares,
} from "@/modules/learning-courses/kinds";
import { PLANS_HREF } from "@/modules/learning-plans/kinds";
import { attendanceStatusOf, enrollmentStatusOf, runStatusOf } from "../kinds";
import type { EnrollmentDto, RunDto } from "../schema";

export const runStatusBadge = (r: Pick<RunDto, "status">) => {
  const s = runStatusOf(r.status);
  return <Badge tone={s.tone}>{s.label}</Badge>;
};

export const enrollmentStatusBadge = (e: Pick<EnrollmentDto, "status">) => {
  const s = enrollmentStatusOf(e.status);
  return <Badge tone={s.tone}>{s.label}</Badge>;
};

export const attendanceBadge = (status: string | undefined) => {
  if (!status) return <span className="text-muted-foreground">—</span>;
  const s = attendanceStatusOf(status);
  return (
    <Badge tone={s.tone} title={s.label}>
      {s.short}
    </Badge>
  );
};

/** «۱۴۰۵/۰۸/۰۱ تا ۱۴۰۵/۰۹/۰۱». */
export const datesText = (r: Pick<RunDto, "startDate" | "endDate">) =>
  r.startDate || r.endDate
    ? `${r.startDate ? formatDateFa(r.startDate) : "؟"} تا ${r.endDate ? formatDateFa(r.endDate) : "؟"}`
    : "—";

export const percentText = (n: number | null) =>
  n === null ? "—" : `${toPersianDigits(String(n).replace(".", "٫"))}٪`;
export const hoursText = (n: number | null) =>
  n === null ? "—" : `${toPersianDigits(String(n).replace(".", "٫"))} ساعت`;

/** «۱۲ نفر (۲ انصراف) / ظرفیت ۲۰». */
export const peopleText = (r: Pick<RunDto, "counts" | "capacity">) =>
  `${toPersianDigits(r.counts.active)} نفر${r.counts.dropped ? ` (+${toPersianDigits(r.counts.dropped)} انصراف/غیبت)` : ""}${
    r.capacity ? ` / ظرفیت ${toPersianDigits(r.capacity)}` : ""
  }`;

/** Facts of a run, for its page and the list popup. */
export function RunFacts({ r }: { r: RunDto }) {
  const shares = weightShares(r.criteria.map((c) => c.weight));
  return (
    <div className="flex flex-col gap-4">
      <DetailList
        items={[
          {
            label: "دوره",
            value: (
              <Link href={`${COURSES_HREF}/${r.course.id}/edit`} className="text-primary hover:underline">
                {r.course.title}
              </Link>
            ),
          },
          { label: "وضعیت", value: runStatusBadge(r) },
          { label: "کد", value: r.code },
          { label: "نحوه‌ی ورود", value: r.entryPath?.name },
          {
            label: "برنامه‌ی سالانه",
            value: r.planItem ? (
              <Link href={`${PLANS_HREF}/${r.planItem.planId}`} className="text-primary hover:underline">
                {r.planItem.label}
              </Link>
            ) : (
              <span className="text-warning">خارج از برنامه</span>
            ),
          },
          { label: "هزینه‌ی واقعی", value: r.cost === null ? null : `${formatNumberFa(r.cost)} ریال` },
          {
            label: "شیوه‌ی ارائه",
            value: <Badge tone={deliveryModeOf(r.delivery).tone}>{r.deliveryLabel}</Badge>,
          },
          { label: "تاریخ", value: datesText(r) },
          { label: "مدرس / منتور", value: r.instructor },
          { label: "مکان", value: r.location },
          {
            label: "لینک کلاس آنلاین",
            value: r.onlineUrl ? (
              <a
                href={r.onlineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
                dir="ltr"
              >
                {r.onlineUrl}
              </a>
            ) : null,
          },
          { label: "شرکت‌کنندگان", value: peopleText(r) },
          { label: "ساعت دوره", value: hoursText(r.totalHours) },
          { label: "حد نصاب قبولی", value: `${toPersianDigits(r.course.passThreshold)}٪` },
          ...(r.status === "finished"
            ? [
                {
                  label: "نتیجه",
                  value: `${toPersianDigits(r.counts.passed)} قبول · ${toPersianDigits(r.counts.failed)} مردود`,
                },
                {
                  label: "ثبت نتایج",
                  value: `${r.finishedBy ?? "—"} · ${r.finishedAt ? formatDateFa(r.finishedAt) : ""}`,
                },
              ]
            : []),
          ...(r.status === "cancelled" ? [{ label: "دلیل لغو", value: r.cancelReason }] : []),
        ]}
      />
      <p className="text-xs text-muted-foreground">
        معیارهای ارزشیابی:{" "}
        {r.criteria
          .map(
            (c, i) =>
              `${c.label} ${toPersianDigits(shares[i] ?? 0)}٪${c.source === "attendance" ? ` (${criterionSourceOf(c.source).label})` : ""}`,
          )
          .join("، ")}
      </p>
      {r.note && <p className="whitespace-pre-line text-sm leading-7">{r.note}</p>}
    </div>
  );
}

/** Sessions of a run as a compact list. */
export function SessionList({ r }: { r: RunDto }) {
  if (!r.sessions.length) {
    return (
      <p className="text-sm text-muted-foreground">
        جلسه‌ای تعریف نشده است؛ بدون جلسه، حضور و غیاب گرفته نمی‌شود و ساعت دوره برای قبول‌شدگان منظور می‌شود.
      </p>
    );
  }
  return (
    <ol className="flex flex-col divide-y divide-border rounded-lg border border-border text-sm">
      {r.sessions.map((s, i) => (
        <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-2">
          <span className="font-medium tabular-nums">جلسه‌ی {toPersianDigits(i + 1)}</span>
          <span>{formatDateFa(s.sessionDate)}</span>
          {s.startTime && (
            <span className="tabular-nums text-muted-foreground">{toPersianDigits(s.startTime)}</span>
          )}
          <span className="text-muted-foreground">{hoursText(s.hours)}</span>
          {s.topic && <span className="text-muted-foreground">· {s.topic}</span>}
        </li>
      ))}
    </ol>
  );
}
