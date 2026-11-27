import Link from "next/link";
import type { ReactNode } from "react";
import { Card, CardTitle } from "@/components/ui/layout";
import { Table, TableFrame } from "@/components/ui/table";
import { formatNumberFa } from "@/lib/date-fa";
import { cn } from "@/lib/utils";
import { ChartView, type ChartProps } from "./chart";
import { ShareBar, type SharePart } from "./tiles";

/**
 * A dashboard card holding one chart: title, optional «مشاهده» link, the chart, and a collapsible
 * table of the same numbers (screen readers, colour-blind readers, exact values — D-1101).
 */
export function ChartFigure({
  title,
  description,
  href,
  empty,
  footer,
  className,
  ...chart
}: Omit<ChartProps, "ariaLabel"> & {
  className?: string;
  title: string;
  description?: string;
  href?: string;
  /** Shown instead of the chart when every value is empty/zero. */
  empty?: string;
  footer?: ReactNode;
}) {
  const hasData = chart.series.some((s) => s.data.some((v) => v));
  return (
    <Card className={cn("flex flex-col gap-3", className)}>
      <CardHead title={title} description={description} href={href} />
      {hasData ? (
        <>
          <ChartView {...chart} ariaLabel={title} />
          <details className="text-xs">
            <summary className="cursor-pointer text-muted-foreground">نمایش جدولی</summary>
            <DataTableView labels={chart.labels} series={chart.series} unit={chart.unit} />
          </details>
        </>
      ) : (
        <p className="py-8 text-center text-sm text-muted-foreground">{empty ?? "داده‌ای ثبت نشده است."}</p>
      )}
      {footer}
    </Card>
  );
}

function DataTableView({ labels, series, unit }: Pick<ChartProps, "labels" | "series" | "unit">) {
  return (
    <TableFrame className="mt-2 max-h-64 overflow-auto">
      <Table className="text-xs">
        <thead>
          <tr>
            <th />
            {series.map((s) => (
              <th key={s.label}>
                {s.label}
                {unit && ` (${unit})`}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {labels.map((label, i) => (
            <tr key={label}>
              <td>{label}</td>
              {series.map((s) => (
                <td key={s.label}>{formatNumberFa(s.data[i] ?? null)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </Table>
    </TableFrame>
  );
}

/** A dashboard card holding one part-to-whole split (no JavaScript). */
export function ShareCard({
  title,
  description,
  href,
  parts,
  empty,
}: {
  title: string;
  description?: string;
  href?: string;
  parts: SharePart[];
  empty?: string;
}) {
  return (
    <Card className="flex flex-col gap-3">
      <CardHead title={title} description={description} href={href} />
      <ShareBar parts={parts} empty={empty} />
    </Card>
  );
}

function CardHead({ title, description, href }: { title: string; description?: string; href?: string }) {
  return (
    <div className="flex items-start justify-between gap-2">
      <div className="flex flex-col gap-0.5">
        <CardTitle className="mb-0">{title}</CardTitle>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      {href && (
        <Link href={href} className="shrink-0 text-xs text-primary hover:underline">
          مشاهده
        </Link>
      )}
    </div>
  );
}
