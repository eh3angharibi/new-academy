"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/components/resource/row-actions";
import { DataTable } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/layout";
import { formatDateTimeFa } from "@/lib/date-fa";
import type { UserDto } from "../schema";

const columns: ColumnDef<UserDto, unknown>[] = [
  { accessorKey: "fullName", header: "نام و نام خانوادگی" },
  { accessorKey: "mobile", header: "موبایل", meta: { className: "tabular-nums" } },
  { accessorKey: "roleName", header: "نقش" },
  {
    accessorKey: "isActive",
    header: "وضعیت",
    cell: ({ row }) =>
      row.original.isActive ? <Badge tone="success">فعال</Badge> : <Badge tone="danger">غیرفعال</Badge>,
    meta: { csv: (r) => (r.isActive ? "فعال" : "غیرفعال") },
  },
  {
    accessorKey: "lastLoginAt",
    header: "آخرین ورود",
    cell: ({ row }) => formatDateTimeFa(row.original.lastLoginAt),
    meta: { csv: (r) => formatDateTimeFa(r.lastLoginAt, "") },
  },
  {
    id: "actions",
    header: "",
    enableSorting: false,
    cell: ({ row }) => (
      <RowActions
        baseHref="/admin/users"
        apiUrl="/api/admin/users"
        id={row.original.id}
        what={`کاربر «${row.original.fullName}»`}
      />
    ),
  },
];

export function UsersTable({ rows }: { rows: UserDto[] }) {
  return <DataTable columns={columns} data={rows} exportName="users" getRowId={(r) => r.id} />;
}
