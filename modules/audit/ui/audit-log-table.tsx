"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/ui/data-table";
import { Badge, type BadgeTone } from "@/components/ui/layout";
import { formatDateTimeFa } from "@/lib/date-fa";

export type AuditRow = {
  id: string;
  createdAt: string;
  actor: string;
  action: string;
  resource: string;
  summary: string;
  metadata: string;
};

const ACTIONS: Record<string, { label: string; tone: BadgeTone }> = {
  create: { label: "ایجاد", tone: "success" },
  update: { label: "ویرایش", tone: "info" },
  delete: { label: "حذف", tone: "danger" },
};

const columns: ColumnDef<AuditRow, unknown>[] = [
  {
    accessorKey: "createdAt",
    header: "زمان",
    cell: ({ row }) => <span className="tabular-nums">{formatDateTimeFa(row.original.createdAt)}</span>,
    meta: { csv: (r) => formatDateTimeFa(r.createdAt) },
  },
  { accessorKey: "actor", header: "کاربر" },
  {
    accessorKey: "action",
    header: "عملیات",
    cell: ({ row }) => {
      const a = ACTIONS[row.original.action];
      return a ? <Badge tone={a.tone}>{a.label}</Badge> : row.original.action;
    },
    meta: { csv: (r) => ACTIONS[r.action]?.label ?? r.action },
  },
  {
    accessorKey: "resource",
    header: "بخش",
    cell: ({ row }) => <code dir="ltr">{row.original.resource}</code>,
  },
  { accessorKey: "summary", header: "شرح" },
  {
    accessorKey: "metadata",
    header: "جزئیات",
    enableSorting: false,
    cell: ({ row }) =>
      row.original.metadata ? (
        <details>
          <summary className="cursor-pointer text-xs text-primary">نمایش</summary>
          <pre dir="ltr" className="max-w-md overflow-auto whitespace-pre-wrap text-xs">
            {row.original.metadata}
          </pre>
        </details>
      ) : null,
  },
];

export function AuditLogTable({ rows }: { rows: AuditRow[] }) {
  return (
    <DataTable columns={columns} data={rows} exportName="audit-log" getRowId={(r) => r.id} pageSize={50} />
  );
}
