"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { EditIcon, ViewIcon } from "@/components/ui/icons";
import { formatDateFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { MODELS_HREF } from "../rules";
import type { CompetencyModelDto } from "../schema";
import { ModelFacts, ModelItems, entryPathText, scopeText, statusBadge, versionText } from "./model-parts";

const columns: ColumnDef<CompetencyModelDto, unknown>[] = [
  { accessorKey: "name", header: "مدل شایستگی", meta: { primary: true } },
  {
    accessorKey: "version",
    header: "نسخه",
    cell: ({ row }) => toPersianDigits(row.original.version),
    meta: { className: "tabular-nums" },
  },
  { id: "scope", header: "گروه شغلی و سطوح", accessorFn: (r) => scopeText(r) },
  {
    id: "entryPath",
    header: "نحوه‌ی ورود",
    accessorFn: (r) => entryPathText(r),
    cell: ({ row }) => <span className="text-muted-foreground">{entryPathText(row.original)}</span>,
  },
  {
    id: "items",
    header: "شایستگی‌ها",
    accessorFn: (r) => r.items.length,
    cell: ({ row }) => toPersianDigits(row.original.items.length),
    meta: { className: "tabular-nums" },
  },
  {
    accessorKey: "status",
    header: "وضعیت",
    cell: ({ row }) => statusBadge(row.original),
    meta: { csv: (r) => r.statusLabel },
  },
  {
    accessorKey: "approvedAt",
    header: "تاریخ تأیید",
    cell: ({ row }) => formatDateFa(row.original.approvedAt),
    meta: { className: "tabular-nums whitespace-nowrap", csv: (r) => formatDateFa(r.approvedAt) },
  },
  {
    id: "actions",
    header: "عملیات",
    enableSorting: false,
    meta: { csv: false },
    cell: ({ row }) => (
      <LinkButton
        href={`${MODELS_HREF}/${row.original.id}`}
        variant="ghost"
        size="icon"
        aria-label={`نمایش مدل «${row.original.name}»`}
        title="نمایش"
      >
        <ViewIcon />
      </LinkButton>
    ),
  },
];

const details: DataTableDetails<CompetencyModelDto> = {
  title: (m) => m.name,
  description: (m) => `${versionText(m)} · ${m.statusLabel}`,
  render: (m) => (
    <div className="flex flex-col gap-4">
      <ModelFacts m={m} />
      <ModelItems m={m} />
    </div>
  ),
  footer: (m) => (
    <>
      <LinkButton href={`${MODELS_HREF}/${m.id}`} variant="outline" icon={<ViewIcon />}>
        صفحه‌ی مدل
      </LinkButton>
      {m.status === "draft" && (
        <LinkButton href={`${MODELS_HREF}/${m.id}/edit`} icon={<EditIcon />}>
          ویرایش
        </LinkButton>
      )}
    </>
  ),
};

export function CompetencyModelTable({ rows }: { rows: CompetencyModelDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="competency-models"
      getRowId={(r) => r.id}
      emptyMessage="مدل شایستگی‌ای در این وضعیت نیست"
    />
  );
}
