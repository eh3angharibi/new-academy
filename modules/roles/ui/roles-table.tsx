"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/components/resource/row-actions";
import { DataTable } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/layout";
import { toPersianDigits } from "@/lib/normalize";
import type { RoleDto } from "../schema";

const columns: ColumnDef<RoleDto, unknown>[] = [
  { accessorKey: "name", header: "نام نقش" },
  { accessorKey: "slug", header: "شناسه", cell: ({ row }) => <code dir="ltr">{row.original.slug}</code> },
  {
    id: "permissions",
    header: "تعداد مجوز",
    accessorFn: (r) => r.permissionKeys.length,
    cell: ({ row }) => (row.original.isSuper ? "همه" : toPersianDigits(row.original.permissionKeys.length)),
  },
  { accessorKey: "userCount", header: "کاربران", cell: ({ row }) => toPersianDigits(row.original.userCount) },
  {
    accessorKey: "isActive",
    header: "وضعیت",
    cell: ({ row }) => (
      <span className="flex gap-1">
        {row.original.isActive ? <Badge tone="success">فعال</Badge> : <Badge tone="danger">غیرفعال</Badge>}
        {row.original.isSystem && <Badge tone="info">سیستمی</Badge>}
      </span>
    ),
    meta: { csv: (r) => (r.isActive ? "فعال" : "غیرفعال") },
  },
  {
    id: "actions",
    header: "",
    enableSorting: false,
    cell: ({ row }) => (
      <RowActions
        baseHref="/admin/roles"
        apiUrl="/api/admin/roles"
        id={row.original.id}
        what={`نقش «${row.original.name}»`}
        canDelete={!row.original.isSystem}
      />
    ),
  },
];

export function RolesTable({ rows }: { rows: RoleDto[] }) {
  return <DataTable columns={columns} data={rows} exportName="roles" getRowId={(r) => r.id} />;
}
