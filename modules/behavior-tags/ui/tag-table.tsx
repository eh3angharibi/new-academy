"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/components/resource/row-actions";
import { DataTable } from "@/components/ui/data-table";
import { ActiveBadge } from "@/components/ui/layout";
import { TAGS_API, TAGS_HREF, type BehaviorTagDto } from "../schema";
import { TagChip } from "./tag-chip";

const columns: ColumnDef<BehaviorTagDto, unknown>[] = [
  {
    accessorKey: "name",
    header: "نام برچسب",
    cell: ({ row }) => <TagChip name={row.original.name} color={row.original.color} />,
  },
  {
    accessorKey: "category",
    header: "دسته‌بندی",
    cell: ({ row }) => row.original.category ?? "بدون دسته",
  },
  {
    accessorKey: "isActive",
    header: "وضعیت",
    cell: ({ row }) => <ActiveBadge active={row.original.isActive} />,
    meta: { csv: (tag) => (tag.isActive ? "فعال" : "غیرفعال") },
  },
  {
    id: "actions",
    header: "عملیات",
    enableSorting: false,
    meta: { csv: false },
    cell: ({ row }) => (
      <RowActions
        baseHref={TAGS_HREF}
        apiUrl={TAGS_API}
        id={row.original.id}
        what={`برچسب «${row.original.name}»`}
        canView={false}
      />
    ),
  },
];

export function BehaviorTagTable({ tags }: { tags: BehaviorTagDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={tags}
      getRowId={(row) => row.id}
      exportName="behavior-tags"
      emptyMessage="هنوز برچسب رفتاری تعریف نشده است."
    />
  );
}
