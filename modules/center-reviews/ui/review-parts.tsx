"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useMemo } from "react";
import { RowActions } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { EditIcon } from "@/components/ui/icons";
import { Badge, DetailList } from "@/components/ui/layout";
import { formatDateFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { AC_HREF, REVIEWS_API, SATISFACTORY_PERCENT } from "@/modules/assessment-centers/kinds";
import type { CriterionAverage, ReviewDto } from "../schema";

const resultBadge = (r: Pick<ReviewDto, "percent" | "satisfactory" | "total" | "max">) =>
  r.percent === null ? (
    "—"
  ) : (
    <Badge tone={r.satisfactory ? "success" : "warning"}>
      {toPersianDigits(r.total)} از {toPersianDigits(r.max)} ({toPersianDigits(r.percent)}٪)
    </Badge>
  );

function columnsFor(centerId: string): ColumnDef<ReviewDto, unknown>[] {
  return [
    { accessorKey: "respondent", header: "پاسخ‌دهنده", meta: { primary: true } },
    { accessorKey: "respondentTypeLabel", header: "نوع" },
    {
      accessorKey: "reviewedAt",
      header: "تاریخ",
      cell: ({ row }) => formatDateFa(row.original.reviewedAt),
      meta: { className: "tabular-nums whitespace-nowrap", csv: (r) => formatDateFa(r.reviewedAt) },
    },
    {
      id: "result",
      header: "نتیجه",
      accessorFn: (r) => r.percent ?? -1,
      cell: ({ row }) => resultBadge(row.original),
      meta: { csv: (r) => `${r.total}/${r.max}` },
    },
    {
      id: "issues",
      header: "نارسایی ابزار",
      accessorFn: (r) => r.toolIssues.length,
      cell: ({ row }) => toPersianDigits(row.original.toolIssues.length),
      meta: { className: "tabular-nums" },
    },
    {
      id: "actions",
      header: "عملیات",
      enableSorting: false,
      meta: { csv: false },
      cell: ({ row }) => (
        <RowActions
          baseHref={`${AC_HREF}/${centerId}/reviews`}
          apiUrl={REVIEWS_API}
          id={row.original.id}
          what={`فرم کیفیت «${row.original.respondent}»`}
          canView={false}
        />
      ),
    },
  ];
}

function detailsFor(centerId: string): DataTableDetails<ReviewDto> {
  return {
    title: (r) => r.respondent,
    description: (r) => `${r.respondentTypeLabel} · ${formatDateFa(r.reviewedAt)}`,
    render: (r) => (
      <div className="flex flex-col gap-4">
        <DetailList
          items={[
            ...r.scores.map((s) => ({
              label: s.title,
              value: `${toPersianDigits(s.score)} از ${toPersianDigits(s.maxScore)}`,
            })),
            { label: "جمع", value: resultBadge(r) },
          ]}
        />
        {r.toolIssues.length > 0 && (
          <div className="flex flex-col gap-1 text-sm">
            <span className="text-xs text-muted-foreground">نارسایی ابزارها</span>
            <ul className="list-disc ps-5">
              {r.toolIssues.map((t, i) => (
                <li key={i}>
                  {t.toolName ? <strong>{t.toolName}: </strong> : null}
                  {t.description}
                </li>
              ))}
            </ul>
          </div>
        )}
        {r.comment && <p className="whitespace-pre-line text-sm leading-7">{r.comment}</p>}
      </div>
    ),
    footer: (r) => (
      <LinkButton href={`${AC_HREF}/${centerId}/reviews/${r.id}/edit`} icon={<EditIcon />}>
        ویرایش
      </LinkButton>
    ),
  };
}

export function ReviewTable({ centerId, rows }: { centerId: string; rows: ReviewDto[] }) {
  const columns = useMemo(() => columnsFor(centerId), [centerId]);
  const details = useMemo(() => detailsFor(centerId), [centerId]);
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="center-reviews"
      getRowId={(r) => r.id}
      emptyMessage="هنوز فرم ارزیابی کیفیتی برای این کانون ثبت نشده است"
    />
  );
}

/** Bars of each criterion’s average (% of its maximum), with the satisfaction line. */
export function CriterionBars({ rows }: { rows: CriterionAverage[] }) {
  if (!rows.length) return null;
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((r) => (
        <li key={r.criterionId} className="flex flex-col gap-1">
          <div className="flex justify-between gap-2 text-xs">
            <span>{r.title}</span>
            <span className="tabular-nums text-muted-foreground">
              {toPersianDigits(r.percent)}٪ · {toPersianDigits(r.answers)} پاسخ
            </span>
          </div>
          <div className="relative h-2 overflow-hidden rounded-full bg-surface-muted">
            <div
              className={r.percent >= SATISFACTORY_PERCENT ? "h-full bg-success" : "h-full bg-warning"}
              style={{ width: `${Math.min(r.percent, 100)}%` }}
            />
            <div
              className="absolute inset-y-0 w-px bg-foreground/40"
              style={{ insetInlineStart: `${SATISFACTORY_PERCENT}%` }}
              title="حد رضایت"
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
