"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/components/resource/row-actions";
import { DataTable } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/layout";
import { PEOPLE_API, PEOPLE_HREF } from "../constants";
import type { PersonDto } from "../schema";

const dash = (v: string | null) => v ?? "—";

const columns: ColumnDef<PersonDto, unknown>[] = [
  { accessorKey: "fullName", header: "نام", meta: { className: "font-medium" } },
  {
    accessorKey: "nationalId",
    header: "کد ملی",
    cell: ({ row }) => dash(row.original.nationalId),
    meta: { className: "tabular-nums" },
  },
  { accessorKey: "employmentStatusLabel", header: "وضعیت اشتغال (کلی)" },
  {
    accessorKey: "currentPosition",
    header: "سمت فعلی",
    cell: ({ row }) => dash(row.original.currentPosition),
  },
  { accessorKey: "entryPath", header: "نحوه ورود", cell: ({ row }) => dash(row.original.entryPath) },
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

export function PeopleTable({ rows }: { rows: PersonDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      rowNumbers
      exportName="people"
      searchPlaceholder="جست‌وجو در جدول…"
      emptyMessage="هنوز فردی ثبت نشده است"
      getRowId={(r) => r.id}
    />
  );
}
