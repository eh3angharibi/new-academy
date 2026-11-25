import Link from "next/link";
import type { ReactNode } from "react";
import { Meter, ShareBar, StatTile } from "@/components/charts/tiles";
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

/** Planned vs actual runs (and people) per quarter, as paired horizontal bars. */
export function QuarterChart({ rows }: { rows: Overview["quarters"] }) {
  const max = Math.max(1, ...rows.flatMap((r) => [r.plannedRuns, r.actualRuns]));
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-5 rounded-sm bg-primary/30" aria-hidden /> برنامه
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-5 rounded-sm bg-primary" aria-hidden /> اجرا
        </span>
      </div>
      {rows
        .filter((r) => r.quarter !== 0 || r.plannedRuns || r.actualRuns)
        .map((r) => (
          <div key={r.quarter} className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-3 text-sm">
            <span className="text-xs">{r.label}</span>
            <div className="flex flex-col gap-1">
              <Bar
                value={r.plannedRuns}
                max={max}
                className="bg-primary/30"
                text={`${fa(r.plannedRuns)} اجرا · ${fa(r.plannedPeople)} نفر`}
              />
              <Bar
                value={r.actualRuns}
                max={max}
                className="bg-primary"
                text={`${fa(r.actualRuns)} اجرا · ${fa(r.actualPeople)} نفر`}
              />
            </div>
          </div>
        ))}
    </div>
  );
}

function Bar({
  value,
  max,
  className,
  text,
}: {
  value: number;
  max: number;
  className: string;
  text: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-3 flex-1 overflow-hidden rounded-e-sm">
        <div
          className={`h-full rounded-e-sm ${className}`}
          style={{ width: `${(value / max) * 100}%`, minWidth: value ? 4 : 0 }}
        />
      </div>
      <span className="w-32 shrink-0 text-xs tabular-nums text-muted-foreground">{text}</span>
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
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${p.avgProgress}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
