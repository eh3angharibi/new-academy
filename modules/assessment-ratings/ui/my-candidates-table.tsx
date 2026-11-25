"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { LinkButton } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { EditIcon, ViewIcon } from "@/components/ui/icons";
import { Badge, DetailList } from "@/components/ui/layout";
import { toPersianDigits } from "@/lib/normalize";
import type { MyCandidate } from "../schema";

export const ASSESSOR_CANDIDATES_HREF = "/assessor/candidates";

const progress = (c: MyCandidate) => `${toPersianDigits(c.filled)} از ${toPersianDigits(c.cells)}`;

const stateBadge = (c: MyCandidate) =>
  c.finalized ? (
    <Badge tone="success">نهایی‌شده</Badge>
  ) : c.editable ? (
    c.filled >= c.cells && c.cells > 0 ? (
      <Badge tone="success">تکمیل</Badge>
    ) : (
      <Badge tone="warning">در انتظار نمره</Badge>
    )
  ) : (
    <Badge>بسته</Badge>
  );

const columns: ColumnDef<MyCandidate, unknown>[] = [
  { accessorKey: "fullName", header: "شرکت‌کننده", meta: { primary: true } },
  { accessorKey: "target", header: "سمت هدف" },
  { id: "center", header: "کانون", accessorFn: (r) => `${r.center.title} (${r.center.code})` },
  {
    id: "progress",
    header: "نمره‌های ثبت‌شده",
    accessorFn: (r) => (r.cells ? r.filled / r.cells : 0),
    cell: ({ row }) => progress(row.original),
    meta: { className: "tabular-nums", csv: (r) => `${r.filled}/${r.cells}` },
  },
  {
    id: "state",
    header: "وضعیت",
    accessorFn: (r) => (r.finalized ? 2 : r.editable ? 0 : 1),
    cell: ({ row }) => stateBadge(row.original),
    meta: { csv: false },
  },
  {
    id: "actions",
    header: "عملیات",
    enableSorting: false,
    meta: { csv: false },
    cell: ({ row }) => (
      <LinkButton
        href={`${ASSESSOR_CANDIDATES_HREF}/${row.original.candidateId}`}
        variant="ghost"
        size="icon"
        aria-label={`برگه‌ی نمره‌ی «${row.original.fullName}»`}
        title={row.original.editable ? "ثبت نمره" : "نمایش"}
      >
        {row.original.editable ? <EditIcon /> : <ViewIcon />}
      </LinkButton>
    ),
  },
];

export function MyCandidatesTable({ rows }: { rows: MyCandidate[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={{
        title: (c) => c.fullName,
        description: (c) => c.center.title,
        render: (c) => (
          <DetailList
            items={[
              { label: "سمت هدف", value: c.target },
              { label: "کانون", value: `${c.center.title} (${c.center.code})` },
              { label: "وضعیت کانون", value: c.center.statusLabel },
              { label: "نمره‌های ثبت‌شده", value: progress(c) },
              { label: "وضعیت", value: stateBadge(c) },
            ]}
          />
        ),
        footer: (c) => (
          <LinkButton href={`${ASSESSOR_CANDIDATES_HREF}/${c.candidateId}`} icon={<EditIcon />}>
            {c.editable ? "ثبت نمره" : "نمایش برگه"}
          </LinkButton>
        ),
      }}
      rowNumbers
      exportName="my-candidates"
      getRowId={(r) => r.candidateId}
      emptyMessage="هنوز فردی برای ارزیابی به شما تخصیص داده نشده است"
    />
  );
}
