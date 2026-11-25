"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { ViewIcon } from "@/components/ui/icons";
import { RUNS_API, RUNS_HREF } from "../kinds";
import type { RunDto } from "../schema";
import { RunFacts, datesText, peopleText, runStatusBadge } from "./run-parts";

const columns: ColumnDef<RunDto, unknown>[] = [
  {
    id: "course",
    header: "دوره",
    accessorFn: (r) => r.course.title,
    meta: { primary: true },
  },
  { accessorKey: "title", header: "اجرا" },
  {
    id: "dates",
    header: "تاریخ",
    accessorFn: (r) => r.startDate ?? "",
    cell: ({ row }) => <span className="whitespace-nowrap">{datesText(row.original)}</span>,
    meta: { csv: (r) => datesText(r) },
  },
  { accessorKey: "deliveryLabel", header: "شیوه‌ی ارائه" },
  {
    id: "people",
    header: "شرکت‌کنندگان",
    accessorFn: (r) => r.counts.active,
    cell: ({ row }) => peopleText(row.original),
    meta: { csv: (r) => String(r.counts.active) },
  },
  {
    accessorKey: "status",
    header: "وضعیت",
    cell: ({ row }) => runStatusBadge(row.original),
    meta: { csv: (r) => r.statusLabel },
  },
  {
    id: "actions",
    header: "عملیات",
    enableSorting: false,
    meta: { csv: false },
    cell: ({ row }) => (
      <RowActions
        baseHref={RUNS_HREF}
        apiUrl={RUNS_API}
        id={row.original.id}
        what={`اجرای «${row.original.title}»`}
        canEdit={row.original.status !== "finished"}
      />
    ),
  },
];

const details: DataTableDetails<RunDto> = {
  title: (r) => `${r.course.title} — ${r.title}`,
  description: (r) => r.statusLabel,
  render: (r) => <RunFacts r={r} />,
  footer: (r) => (
    <LinkButton href={`${RUNS_HREF}/${r.id}`} icon={<ViewIcon />}>
      صفحه‌ی اجرا و شرکت‌کنندگان
    </LinkButton>
  ),
};

export function RunTable({ rows }: { rows: RunDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="learning-runs"
      getRowId={(r) => r.id}
      emptyMessage="اجرایی در این وضعیت ثبت نشده است"
    />
  );
}
