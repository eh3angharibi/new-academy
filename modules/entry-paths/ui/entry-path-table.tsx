"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { EditIcon, ViewIcon } from "@/components/ui/icons";
import { toPersianDigits } from "@/lib/normalize";
import { ENTRY_PATHS_API, ENTRY_PATHS_HREF } from "../constants";
import type { EntryPathDto } from "../schema";
import { EntryPathSummary, familiesText, kindBadge, periodText, statusBadge } from "./entry-path-parts";

const columns: ColumnDef<EntryPathDto, unknown>[] = [
  { accessorKey: "name", header: "نحوه‌ی ورود", meta: { primary: true } },
  {
    accessorKey: "kind",
    header: "نوع",
    cell: ({ row }) => kindBadge(row.original),
    meta: { csv: (r) => r.kindLabel },
  },
  {
    id: "families",
    header: "گروه‌های شغلی هدف",
    accessorFn: (r) => familiesText(r),
    cell: ({ row }) => (
      <span className="line-clamp-2 max-w-xs text-muted-foreground">{familiesText(row.original)}</span>
    ),
  },
  {
    id: "period",
    header: "بازه",
    accessorFn: (r) => r.startDate ?? "",
    cell: ({ row }) => periodText(row.original),
    meta: { className: "tabular-nums whitespace-nowrap", csv: (r) => periodText(r) },
  },
  {
    id: "people",
    header: "ورودی‌ها",
    accessorFn: (r) => r.stats.people,
    cell: ({ row }) => toPersianDigits(row.original.stats.people),
    meta: { className: "tabular-nums" },
  },
  {
    accessorKey: "status",
    header: "وضعیت",
    cell: ({ row }) => statusBadge(row.original),
    meta: { csv: (r) => `${r.statusLabel}${r.isActive ? "" : " (غیرفعال)"}` },
  },
  {
    id: "actions",
    header: "عملیات",
    enableSorting: false,
    meta: { csv: false },
    cell: ({ row }) => (
      <RowActions
        baseHref={ENTRY_PATHS_HREF}
        apiUrl={ENTRY_PATHS_API}
        id={row.original.id}
        what={`نحوه‌ی ورود «${row.original.name}»`}
      />
    ),
  },
];

const details: DataTableDetails<EntryPathDto> = {
  title: (p) => p.name,
  description: (p) => `${p.kindLabel} · ${p.statusLabel}`,
  render: (p) => <EntryPathSummary p={p} />,
  footer: (p) => (
    <>
      <LinkButton href={`${ENTRY_PATHS_HREF}/${p.id}`} variant="outline" icon={<ViewIcon />}>
        فهرست ورودی‌ها
      </LinkButton>
      <LinkButton href={`${ENTRY_PATHS_HREF}/${p.id}/edit`} icon={<EditIcon />}>
        ویرایش
      </LinkButton>
    </>
  ),
};

export function EntryPathTable({ rows }: { rows: EntryPathDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="entry-paths"
      getRowId={(r) => r.id}
      emptyMessage="هنوز نحوه‌ی ورودی تعریف نشده است"
    />
  );
}
