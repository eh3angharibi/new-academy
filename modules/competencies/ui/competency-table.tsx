"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { EditIcon } from "@/components/ui/icons";
import { Badge } from "@/components/ui/layout";
import { toPersianDigits } from "@/lib/normalize";
import { COMPETENCIES_API, COMPETENCIES_HREF } from "../constants";
import type { CompetencyDto } from "../schema";
import { CompetencySummary, categoryBadge, scaleText, scoringBadge } from "./competency-parts";

const columns: ColumnDef<CompetencyDto, unknown>[] = [
  { accessorKey: "name", header: "شایستگی", meta: { primary: true } },
  { accessorKey: "code", header: "کد", meta: { className: "whitespace-nowrap", csv: (r) => r.code ?? "" } },
  {
    accessorKey: "category",
    header: "دسته",
    cell: ({ row }) => categoryBadge(row.original),
    meta: { csv: (r) => r.categoryLabel },
  },
  {
    accessorKey: "scoring",
    header: "نحوه‌ی سنجش",
    cell: ({ row }) => scoringBadge(row.original),
    meta: { csv: (r) => r.scoringLabel },
  },
  {
    id: "scale",
    header: "مقیاس",
    accessorFn: (r) => scaleText(r),
    cell: ({ row }) => <span className="text-muted-foreground">{scaleText(row.original)}</span>,
  },
  {
    id: "indicators",
    header: "شاخص‌ها",
    accessorFn: (r) => r.indicators.length,
    cell: ({ row }) => toPersianDigits(row.original.indicators.length),
    meta: { className: "tabular-nums", csv: (r) => r.indicators.join(" | ") },
  },
  {
    accessorKey: "isActive",
    header: "وضعیت",
    cell: ({ row }) => (
      <Badge tone={row.original.isActive ? "success" : "danger"}>
        {row.original.isActive ? "فعال" : "غیرفعال"}
      </Badge>
    ),
    meta: { csv: (r) => (r.isActive ? "فعال" : "غیرفعال") },
  },
  {
    id: "actions",
    header: "عملیات",
    enableSorting: false,
    meta: { csv: false },
    cell: ({ row }) => (
      <RowActions
        baseHref={COMPETENCIES_HREF}
        apiUrl={COMPETENCIES_API}
        id={row.original.id}
        what={`شایستگی «${row.original.name}»`}
        canView={false}
      />
    ),
  },
];

const details: DataTableDetails<CompetencyDto> = {
  title: (c) => c.name,
  description: (c) => `${c.categoryLabel} · ${c.scoringLabel}`,
  render: (c) => <CompetencySummary c={c} />,
  footer: (c) => (
    <LinkButton href={`${COMPETENCIES_HREF}/${c.id}/edit`} icon={<EditIcon />}>
      ویرایش
    </LinkButton>
  ),
};

export function CompetencyTable({ rows }: { rows: CompetencyDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="competencies"
      getRowId={(r) => r.id}
      emptyMessage="هنوز شایستگی‌ای در این دسته تعریف نشده است"
    />
  );
}
