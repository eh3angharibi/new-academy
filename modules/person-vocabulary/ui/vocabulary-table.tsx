"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useMemo } from "react";
import { RowActions } from "@/components/resource/row-actions";
import { DataTable } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/layout";
import { toPersianDigits } from "@/lib/normalize";
import {
  vocabularyHref,
  vocabularyKindByKey,
  vocabularyParentKind,
  type PersonVocabularyKey,
} from "../kinds";
import type { PersonVocabularyDto } from "../schema";

export function VocabularyTable({
  kindKey,
  rows,
}: {
  kindKey: PersonVocabularyKey;
  rows: PersonVocabularyDto[];
}) {
  const kind = vocabularyKindByKey(kindKey)!;
  const parent = vocabularyParentKind(kind);
  const columns = useMemo<ColumnDef<PersonVocabularyDto, unknown>[]>(
    () => [
      {
        id: "row",
        header: "ردیف",
        enableSorting: false,
        cell: ({ row, table }) =>
          toPersianDigits(table.getSortedRowModel().flatRows.findIndex((r) => r.id === row.id) + 1),
        meta: { csv: false, className: "w-16" },
      },
      { accessorKey: "name", header: kind.label },
      ...(parent
        ? [
            {
              id: "parent",
              header: parent.label,
              accessorFn: (r: PersonVocabularyDto) => r.parentName ?? "",
            } satisfies ColumnDef<PersonVocabularyDto, unknown>,
          ]
        : []),
      {
        accessorKey: "sortOrder",
        header: "ترتیب",
        cell: ({ row }) => toPersianDigits(row.original.sortOrder),
      },
      {
        accessorKey: "isActive",
        header: "وضعیت",
        cell: ({ row }) =>
          row.original.isActive ? <Badge tone="success">فعال</Badge> : <Badge tone="danger">غیرفعال</Badge>,
        meta: { csv: (r) => (r.isActive ? "فعال" : "غیرفعال") },
      },
      {
        id: "actions",
        header: "عملیات",
        enableSorting: false,
        meta: { csv: false },
        cell: ({ row }) => (
          <RowActions
            baseHref={vocabularyHref(kind)}
            apiUrl="/api/admin/person-vocabulary"
            id={row.original.id}
            what={`${kind.label} «${row.original.name}»`}
          />
        ),
      },
    ],
    [kind, parent],
  );
  return (
    <DataTable
      columns={columns}
      data={rows}
      exportName={`person-vocabulary-${kind.path}`}
      getRowId={(r) => r.id}
      emptyMessage={`هنوز مقداری برای «${kind.label}» تعریف نشده است`}
    />
  );
}
