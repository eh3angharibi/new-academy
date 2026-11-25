"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { EditIcon, JobIcon } from "@/components/ui/icons";
import { Badge, DetailList } from "@/components/ui/layout";
import { formatDateTimeFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { FAMILIES_API, FAMILIES_HREF, TITLES_HREF } from "@/modules/positions/paths";
import type { JobFamilyDto } from "../schema";

const status = (active: boolean) =>
  active ? <Badge tone="success">فعال</Badge> : <Badge tone="danger">غیرفعال</Badge>;

const columns: ColumnDef<JobFamilyDto, unknown>[] = [
  { accessorKey: "name", header: "گروه شغلی", meta: { primary: true } },
  {
    accessorKey: "titleCount",
    header: "عنوان‌های شغلی",
    cell: ({ row }) => toPersianDigits(row.original.titleCount),
    meta: { className: "tabular-nums" },
  },
  {
    accessorKey: "isActive",
    header: "وضعیت",
    cell: ({ row }) => status(row.original.isActive),
    meta: { csv: (r) => (r.isActive ? "فعال" : "غیرفعال") },
  },
  {
    id: "actions",
    header: "عملیات",
    enableSorting: false,
    cell: ({ row }) => (
      <RowActions
        baseHref={FAMILIES_HREF}
        apiUrl={FAMILIES_API}
        id={row.original.id}
        what={`گروه شغلی «${row.original.name}»`}
        canView={false}
      />
    ),
  },
];

const details: DataTableDetails<JobFamilyDto> = {
  title: (f) => f.name,
  description: () => "گروه شغلی",
  render: (f) => (
    <DetailList
      items={[
        { label: "تعداد عنوان‌های شغلی", value: toPersianDigits(f.titleCount) },
        { label: "وضعیت", value: status(f.isActive) },
        { label: "شرح", value: f.description },
        { label: "ترتیب نمایش", value: toPersianDigits(f.sortOrder) },
        { label: "آخرین ویرایش", value: formatDateTimeFa(f.updatedAt) },
      ]}
    />
  ),
  footer: (f) => (
    <>
      <LinkButton href={`${FAMILIES_HREF}/${f.id}/edit`} variant="outline" icon={<EditIcon />}>
        ویرایش
      </LinkButton>
      <LinkButton href={`${TITLES_HREF}?familyId=${f.id}`} icon={<JobIcon />}>
        عنوان‌های این گروه
      </LinkButton>
    </>
  ),
};

export function JobFamilyTable({ rows }: { rows: JobFamilyDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="job-families"
      getRowId={(r) => r.id}
      emptyMessage="هنوز گروه شغلی تعریف نشده است"
    />
  );
}
