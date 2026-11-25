"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { EditIcon } from "@/components/ui/icons";
import { Badge, DetailList } from "@/components/ui/layout";
import { toPersianDigits } from "@/lib/normalize";
import { RATING_SCALES_API, RATING_SCALES_HREF } from "../constants";
import type { RatingScaleDto } from "../schema";
import { ScaleBar, defaultBadge, levelsText } from "./scale-parts";

const statusCell = (s: RatingScaleDto) => (
  <span className="inline-flex flex-wrap gap-1">
    {s.isDefault && defaultBadge()}
    <Badge tone={s.isActive ? "success" : "danger"}>{s.isActive ? "فعال" : "غیرفعال"}</Badge>
  </span>
);

const columns: ColumnDef<RatingScaleDto, unknown>[] = [
  { accessorKey: "name", header: "مقیاس", meta: { primary: true } },
  {
    id: "levels",
    header: "سطوح",
    enableSorting: false,
    accessorFn: (r) => levelsText(r.levels),
    cell: ({ row }) => <ScaleBar levels={row.original.levels} />,
    meta: { className: "min-w-72" },
  },
  {
    id: "competencies",
    header: "شایستگی‌ها",
    accessorFn: (r) => r.competencyCount,
    cell: ({ row }) =>
      row.original.isDefault
        ? `${toPersianDigits(row.original.competencyCount)} + بدون مقیاس اختصاصی`
        : toPersianDigits(row.original.competencyCount),
    meta: { className: "tabular-nums whitespace-nowrap" },
  },
  {
    id: "status",
    header: "وضعیت",
    accessorFn: (r) => (r.isDefault ? 0 : r.isActive ? 1 : 2),
    cell: ({ row }) => statusCell(row.original),
    meta: {
      csv: (r) => [r.isDefault && "پیش‌فرض", r.isActive ? "فعال" : "غیرفعال"].filter(Boolean).join("، "),
    },
  },
  {
    id: "actions",
    header: "عملیات",
    enableSorting: false,
    meta: { csv: false },
    cell: ({ row }) => (
      <RowActions
        baseHref={RATING_SCALES_HREF}
        apiUrl={RATING_SCALES_API}
        id={row.original.id}
        what={`مقیاس «${row.original.name}»`}
        canView={false}
        canDelete={!row.original.isDefault}
      />
    ),
  },
];

const details: DataTableDetails<RatingScaleDto> = {
  title: (s) => s.name,
  description: (s) => (s.isDefault ? "مقیاس پیش‌فرض" : undefined),
  render: (s) => (
    <div className="flex flex-col gap-4">
      <ScaleBar levels={s.levels} />
      <DetailList
        items={[
          ...s.levels.map((l) => ({
            label: `سطح ${toPersianDigits(l.sortOrder)}: ${l.title}`,
            value: `از ${toPersianDigits(l.minScore)} تا ${l.maxScore === 100 ? "۱۰۰" : `کمتر از ${toPersianDigits(l.maxScore)}`}`,
          })),
          { label: "شایستگی‌های با این مقیاس", value: toPersianDigits(s.competencyCount) },
          { label: "وضعیت", value: statusCell(s) },
        ]}
      />
      {s.description && <p className="whitespace-pre-line text-sm leading-7">{s.description}</p>}
    </div>
  ),
  footer: (s) => (
    <LinkButton href={`${RATING_SCALES_HREF}/${s.id}/edit`} icon={<EditIcon />}>
      ویرایش
    </LinkButton>
  ),
};

export function RatingScaleTable({ rows }: { rows: RatingScaleDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="rating-scales"
      getRowId={(r) => r.id}
      emptyMessage="هنوز مقیاسی تعریف نشده است"
    />
  );
}
