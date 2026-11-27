import Link from "next/link";
import type { ReactNode } from "react";
import { ChartView } from "@/components/charts/chart";
import { Meter, ProgressTrack, ShareBar, StatTile } from "@/components/charts/tiles";
import { Table, TableFrame } from "@/components/ui/table";
import { formatNumberFa } from "@/lib/date-fa";
import { PATHS_HREF } from "../kinds";
import type { Metric, Overview } from "../overview";

const fa = (n: number | null) => formatNumberFa(n);

/** A KPI tile: actual vs target with a bar and a pro-rata status. */
export function MetricCard(props: {
  label: string;
  metric: Metric;
  unit?: string;
  hint?: ReactNode;
  invert?: boolean;
}) {
  return <Meter {...props} noTarget="بدون هدف (برنامه‌ی سال تعریف نشده)" />;
}

export { StatTile };

/** Planned vs actual runs per quarter (Chart.js); people counts in the table under it. */
export function QuarterChart({ rows }: { rows: Overview["quarters"] }) {
  const shown = rows.filter((r) => r.quarter !== 0 || r.plannedRuns || r.actualRuns);
  if (!shown.some((r) => r.plannedRuns || r.actualRuns)) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        برای این سال اجرایی برنامه‌ریزی نشده است.
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <ChartView
        type="bar"
        labels={shown.map((r) => r.label)}
        series={[
          { label: "برنامه", data: shown.map((r) => r.plannedRuns), tone: "muted" },
          { label: "اجرا", data: shown.map((r) => r.actualRuns) },
        ]}
        unit="اجرا"
        ariaLabel="برنامه در برابر اجرا در هر فصل"
      />
      <details className="text-xs">
        <summary className="cursor-pointer text-muted-foreground">نمایش جدولی (با تعداد نفرات)</summary>
        <TableFrame className="mt-2">
          <Table className="text-xs tabular-nums">
            <thead>
              <tr>
                <th>فصل</th>
                <th>برنامه</th>
                <th>اجرا</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.quarter}>
                  <td>{r.label}</td>
                  <td>
                    {fa(r.plannedRuns)} اجرا · {fa(r.plannedPeople)} نفر
                  </td>
                  <td>
                    {fa(r.actualRuns)} اجرا · {fa(r.actualPeople)} نفر
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </TableFrame>
      </details>
    </div>
  );
}

/** Man-hours by learning type as one segmented bar (the 70-20-10 balance). */
export function MixBar({ rows }: { rows: Overview["mix"] }) {
  return (
    <ShareBar
      parts={rows.map((r) => ({
        key: r.value,
        label: r.label,
        value: r.hours,
        detail: `${fa(r.hours)} نفر-ساعت، ${fa(r.runs)} اجرا`,
      }))}
      empty="هنوز ساعتی در این سال تحقق نیافته است (پس از «ثبت نتایج» اجراها)."
    />
  );
}

/** Progress of the population on each active learning path. */
export function PathsProgress({ rows }: { rows: Overview["paths"] }) {
  if (!rows.length) {
    return (
      <p className="text-sm text-muted-foreground">
        مسیر یادگیری فعالی تعریف نشده است.{" "}
        <Link href={`${PATHS_HREF}/new`} className="text-primary hover:underline">
          تعریف مسیر
        </Link>
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((p) => (
        <li key={p.id} className="flex flex-col gap-1 text-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <Link href={`${PATHS_HREF}/${p.id}`} className="font-medium text-primary hover:underline">
              {p.name}
            </Link>
            <span className="text-xs text-muted-foreground">
              {fa(p.inScope)} نفر مشمول · {fa(p.completed)} تکمیل · میانگین {fa(p.avgProgress)}٪
            </span>
          </div>
          <ProgressTrack percent={p.avgProgress} label={`پیشرفت ${p.name}`} />
        </li>
      ))}
    </ul>
  );
}
