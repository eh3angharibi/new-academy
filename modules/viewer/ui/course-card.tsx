import { Card, DetailList } from "@/components/ui/layout";
import { Table, TableFrame } from "@/components/ui/table";
import { formatDateFa, formatNumberFa } from "@/lib/date-fa";
import type { MyCourse } from "../learning";
import { LicenseButton } from "./license-button";
import { StatusBadge } from "./parts";

const pct = (v: number | null) => (v === null ? null : `${formatNumberFa(v)}٪`);

const period = (start: string | null, end: string | null) =>
  start ? `${formatDateFa(start)}${end && end !== start ? ` تا ${formatDateFa(end)}` : ""}` : "اعلام نشده";

/** One own enrollment: schedule, place/link, status, results after finish, licence, sessions. */
export function CourseCard({ c }: { c: MyCourse }) {
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col">
          <h3 className="font-bold">{c.course}</h3>
          <span className="text-xs text-muted-foreground">{c.run}</span>
        </div>
        <StatusBadge label={c.statusLabel} tone={c.statusTone} />
      </div>
      <DetailList
        items={[
          { label: "نوع یادگیری / شیوه‌ی ارائه", value: `${c.learningTypeLabel} · ${c.deliveryLabel}` },
          { label: "تاریخ", value: period(c.startDate, c.endDate) },
          { label: "مدرس", value: c.instructor },
          { label: "محل برگزاری", value: c.location },
          {
            label: "کلاس آنلاین",
            value: c.onlineUrl ? (
              <a
                href={c.onlineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline"
              >
                ورود به کلاس
              </a>
            ) : null,
          },
          { label: "درصد حضور", value: pct(c.attendancePercent) },
          ...(c.finished
            ? [
                { label: "نتیجه‌ی ارزشیابی", value: pct(c.achievedPercent) },
                {
                  label: "ساعت آموزشی کسب‌شده",
                  value: c.earnedHours === null ? null : formatNumberFa(c.earnedHours),
                },
              ]
            : [{ label: "وضعیت اجرا", value: c.runStatusLabel }]),
        ]}
      />
      {c.hasLicense && <LicenseButton enrollmentId={c.id} />}
      {!!c.links.length && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <span className="text-muted-foreground">منابع دوره:</span>
          {c.links.map((l) => (
            <a
              key={l.url}
              href={l.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline"
            >
              {l.title}
            </a>
          ))}
        </div>
      )}
      {!!c.sessions.length && (
        <details>
          <summary className="cursor-pointer text-sm font-medium text-primary">
            جلسات ({formatNumberFa(c.sessions.length)})
          </summary>
          <TableFrame className="mt-2">
            <Table>
              <thead>
                <tr>
                  <th>تاریخ</th>
                  <th>ساعت شروع</th>
                  <th>مدت (ساعت)</th>
                  <th>موضوع</th>
                  <th>حضور شما</th>
                </tr>
              </thead>
              <tbody>
                {c.sessions.map((s, i) => (
                  <tr key={i}>
                    <td className="whitespace-nowrap">{formatDateFa(s.date)}</td>
                    <td className="tabular-nums">{s.startTime ?? "—"}</td>
                    <td>{formatNumberFa(s.hours)}</td>
                    <td>{s.topic ?? "—"}</td>
                    <td>{s.attendance ?? "ثبت نشده"}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </TableFrame>
        </details>
      )}
    </Card>
  );
}
