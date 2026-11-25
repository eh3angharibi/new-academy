"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { EditIcon, ViewIcon } from "@/components/ui/icons";
import { Badge } from "@/components/ui/layout";
import { toPersianDigits } from "@/lib/normalize";
import { PEOPLE_API, PEOPLE_HREF } from "../constants";
import type { PersonDto } from "../schema";
import { PersonDetails } from "./person-details";

const dash = (v: string | number | null) => (v == null ? "—" : v);

const columns: ColumnDef<PersonDto, unknown>[] = [
  {
    accessorKey: "rowNo",
    header: "ردیف",
    cell: ({ row }) => toPersianDigits(row.original.rowNo),
    meta: { className: "w-16 tabular-nums text-muted-foreground" },
  },
  { accessorKey: "fullName", header: "نام", meta: { primary: true } },
  {
    accessorKey: "mobile",
    header: "شماره تماس",
    cell: ({ row }) => (row.original.mobile ? <span dir="ltr">{row.original.mobile}</span> : "—"),
    meta: { className: "tabular-nums" },
  },
  {
    accessorKey: "age",
    header: "سن",
    cell: ({ row }) => (row.original.age == null ? "—" : toPersianDigits(row.original.age)),
    meta: { className: "tabular-nums" },
  },
  {
    accessorKey: "educationLevelName",
    header: "تحصیلات",
    cell: ({ row }) => dash(row.original.educationLevelName),
  },
  { accessorKey: "provinceName", header: "استان", cell: ({ row }) => dash(row.original.provinceName) },
  { accessorKey: "employmentStatusLabel", header: "وضعیت اشتغال (کلی)" },
  {
    accessorKey: "isActive",
    header: "وضعیت رکورد",
    cell: ({ row }) =>
      row.original.isActive ? <Badge tone="success">فعال</Badge> : <Badge tone="danger">غیرفعال</Badge>,
    meta: { csv: (r) => (r.isActive ? "فعال" : "غیرفعال") },
  },
  {
    id: "actions",
    header: "عملیات",
    enableSorting: false,
    cell: ({ row }) => (
      <RowActions
        baseHref={PEOPLE_HREF}
        apiUrl={PEOPLE_API}
        id={row.original.id}
        what={`«${row.original.fullName}»`}
      />
    ),
  },
];

const details: DataTableDetails<PersonDto> = {
  title: (p) => p.fullName,
  description: (p) => `ردیف ${toPersianDigits(p.rowNo)}`,
  render: (p) => <PersonDetails person={p} showName={false} />,
  footer: (p) => (
    <>
      <LinkButton href={`${PEOPLE_HREF}/${p.id}/edit`} variant="outline" icon={<EditIcon />}>
        ویرایش
      </LinkButton>
      <LinkButton href={`${PEOPLE_HREF}/${p.id}`} icon={<ViewIcon />}>
        صفحه‌ی کامل
      </LinkButton>
    </>
  ),
};

export function PeopleTable({ rows }: { rows: PersonDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      exportName="people"
      searchPlaceholder="جست‌وجو در جدول…"
      emptyMessage="هنوز فردی ثبت نشده است"
      getRowId={(r) => r.id}
    />
  );
}
