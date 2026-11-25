"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { EditIcon, ViewIcon } from "@/components/ui/icons";
import { toPersianDigits } from "@/lib/normalize";
import { AC_HREF } from "../kinds";
import type { CenterDto } from "../schema";
import { CenterFacts, centerPeriodText, centerStatusBadge, qualityBadge, qualityText } from "./center-parts";

const columns: ColumnDef<CenterDto, unknown>[] = [
  { accessorKey: "title", header: "کانون", meta: { primary: true } },
  {
    accessorKey: "code",
    header: "کد",
    cell: ({ row }) => <span dir="ltr">{row.original.code}</span>,
    meta: { className: "whitespace-nowrap" },
  },
  { id: "entryPath", header: "نحوه‌ی ورود", accessorFn: (r) => r.entryPath.name },
  {
    id: "period",
    header: "زمان",
    accessorFn: (r) => r.startDate ?? "",
    cell: ({ row }) => centerPeriodText(row.original),
    meta: { className: "tabular-nums whitespace-nowrap", csv: (r) => centerPeriodText(r) },
  },
  {
    id: "candidates",
    header: "شرکت‌کنندگان",
    accessorFn: (r) => r.candidates.total,
    cell: ({ row }) => toPersianDigits(row.original.candidates.total),
    meta: { className: "tabular-nums" },
  },
  {
    id: "quality",
    header: "کیفیت",
    accessorFn: (r) => r.quality.percent ?? -1,
    cell: ({ row }) => qualityBadge(row.original.quality),
    meta: { csv: (r) => qualityText(r.quality) },
  },
  {
    accessorKey: "status",
    header: "وضعیت",
    cell: ({ row }) => centerStatusBadge(row.original),
    meta: { csv: (r) => r.statusLabel },
  },
  {
    id: "actions",
    header: "عملیات",
    enableSorting: false,
    meta: { csv: false },
    cell: ({ row }) => (
      <LinkButton
        href={`${AC_HREF}/${row.original.id}`}
        variant="ghost"
        size="icon"
        aria-label={`نمایش کانون «${row.original.title}»`}
        title="نمایش"
      >
        <ViewIcon />
      </LinkButton>
    ),
  },
];

const details: DataTableDetails<CenterDto> = {
  title: (c) => c.title,
  description: (c) => `${c.code} · ${c.statusLabel}`,
  render: (c) => <CenterFacts c={c} />,
  footer: (c) => (
    <>
      <LinkButton href={`${AC_HREF}/${c.id}`} variant="outline" icon={<ViewIcon />}>
        صفحه‌ی کانون
      </LinkButton>
      <LinkButton href={`${AC_HREF}/${c.id}/edit`} icon={<EditIcon />}>
        ویرایش
      </LinkButton>
    </>
  ),
};

export function CenterTable({ rows }: { rows: CenterDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="assessment-centers"
      getRowId={(r) => r.id}
      emptyMessage="کانونی در این وضعیت نیست"
    />
  );
}
