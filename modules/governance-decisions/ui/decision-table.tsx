"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { EditIcon } from "@/components/ui/icons";
import { Badge, DetailList } from "@/components/ui/layout";
import { formatDateFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { DECISIONS_API, DECISIONS_HREF, decisionBodyOf } from "../kinds";
import type { DecisionDto } from "../schema";

const authorityCell = (d: DecisionDto) => <Badge tone={decisionBodyOf(d.body).tone}>{d.authority}</Badge>;

const usesText = (d: DecisionDto) =>
  `${toPersianDigits(d.uses.certificates)} گواهینامه · ${toPersianDigits(d.uses.certificateEvents)} رویداد گواهینامه`;

const columns: ColumnDef<DecisionDto, unknown>[] = [
  { accessorKey: "subject", header: "موضوع", meta: { primary: true } },
  {
    accessorKey: "number",
    header: "شماره",
    cell: ({ row }) => <span dir="ltr">{row.original.number}</span>,
    meta: { className: "tabular-nums" },
  },
  {
    accessorKey: "decidedAt",
    header: "تاریخ",
    cell: ({ row }) => formatDateFa(row.original.decidedAt),
    meta: { csv: (r) => formatDateFa(r.decidedAt) },
  },
  {
    accessorKey: "authority",
    header: "مرجع",
    cell: ({ row }) => authorityCell(row.original),
  },
  {
    id: "uses",
    header: "ارجاع‌ها",
    accessorFn: (r) => r.uses.certificates + r.uses.certificateEvents,
    cell: ({ row }) => toPersianDigits(row.original.uses.certificates + row.original.uses.certificateEvents),
    meta: { className: "tabular-nums" },
  },
  {
    id: "actions",
    header: "عملیات",
    enableSorting: false,
    meta: { csv: false },
    cell: ({ row }) => (
      <RowActions
        baseHref={DECISIONS_HREF}
        apiUrl={DECISIONS_API}
        id={row.original.id}
        what={`مصوبه‌ی «${row.original.subject}»`}
        canView={false}
      />
    ),
  },
];

const details: DataTableDetails<DecisionDto> = {
  title: (d) => d.subject,
  description: (d) => `${d.authority} · شماره‌ی ${d.number}`,
  render: (d) => (
    <div className="flex flex-col gap-4">
      <DetailList
        items={[
          { label: "مرجع", value: authorityCell(d) },
          { label: "شماره", value: <span dir="ltr">{d.number}</span> },
          { label: "تاریخ", value: formatDateFa(d.decidedAt) },
          { label: "ارجاع‌ها", value: usesText(d) },
        ]}
      />
      {d.description && <p className="whitespace-pre-line text-sm leading-7">{d.description}</p>}
    </div>
  ),
  footer: (d) => (
    <LinkButton href={`${DECISIONS_HREF}/${d.id}/edit`} icon={<EditIcon />}>
      ویرایش
    </LinkButton>
  ),
};

export function DecisionTable({ rows }: { rows: DecisionDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="governance-decisions"
      getRowId={(r) => r.id}
      emptyMessage="هنوز مصوبه‌ای ثبت نشده است"
    />
  );
}
