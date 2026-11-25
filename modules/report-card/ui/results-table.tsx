"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { LinkButton } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { FileIcon, ViewIcon } from "@/components/ui/icons";
import { DetailList } from "@/components/ui/layout";
import { formatDateFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { AC_HREF } from "@/modules/assessment-centers/kinds";
import { RESULTS_HREF, type ResultRow } from "../schema";
import { recommendationBadge } from "./report-parts";

const fa = (n: number | null) => (n === null ? "—" : toPersianDigits(n));

const columns: ColumnDef<ResultRow, unknown>[] = [
  { accessorKey: "fullName", header: "فرد", meta: { primary: true } },
  { id: "center", header: "کانون", accessorFn: (r) => r.center.title },
  { accessorKey: "target", header: "سمت هدف" },
  {
    accessorKey: "finalScore",
    header: "نتیجه‌ی نهایی",
    cell: ({ row }) => <span className="font-medium">{fa(row.original.finalScore)}</span>,
    meta: { className: "tabular-nums" },
  },
  {
    accessorKey: "recommendation",
    header: "توصیه",
    cell: ({ row }) => recommendationBadge(row.original) ?? "—",
    meta: { csv: (r) => r.recommendationLabel ?? "" },
  },
  {
    accessorKey: "finalizedAt",
    header: "تاریخ",
    cell: ({ row }) => formatDateFa(row.original.finalizedAt),
    meta: { className: "tabular-nums whitespace-nowrap", csv: (r) => formatDateFa(r.finalizedAt) },
  },
  {
    id: "actions",
    header: "عملیات",
    enableSorting: false,
    meta: { csv: false },
    cell: ({ row }) => (
      <LinkButton
        href={`${RESULTS_HREF}/${row.original.personId}`}
        variant="ghost"
        size="icon"
        aria-label={`کارنامه‌ی «${row.original.fullName}»`}
        title="کارنامه"
      >
        <FileIcon />
      </LinkButton>
    ),
  },
];

export function ResultsTable({ rows }: { rows: ResultRow[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={{
        title: (r) => r.fullName,
        description: (r) => `${r.center.title} · ${formatDateFa(r.finalizedAt)}`,
        render: (r) => (
          <DetailList
            items={[
              { label: "کد ملی", value: r.nationalId },
              { label: "کانون", value: `${r.center.title} (${r.center.code})` },
              { label: "سمت هدف", value: r.target },
              { label: "نمره‌ی کانون", value: fa(r.centerScore) },
              { label: "نمره‌ی روانشناسی", value: fa(r.psychologyScore) },
              { label: "نتیجه‌ی نهایی", value: fa(r.finalScore) },
              { label: "توصیه", value: recommendationBadge(r) },
            ]}
          />
        ),
        footer: (r) => (
          <>
            <LinkButton href={`${AC_HREF}/${r.center.id}`} variant="outline" icon={<ViewIcon />}>
              صفحه‌ی کانون
            </LinkButton>
            <LinkButton href={`${RESULTS_HREF}/${r.personId}`} icon={<FileIcon />}>
              کارنامه
            </LinkButton>
          </>
        ),
      }}
      rowNumbers
      exportName="assessment-results"
      getRowId={(r) => r.candidateId}
      emptyMessage="هنوز نتیجه‌ی نهایی‌شده‌ای نیست"
    />
  );
}
