"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { Badge, DetailList } from "@/components/ui/layout";
import { formatNumberFa } from "@/lib/date-fa";
import type { HoldingRow, Metric } from "../overview";

const fa = (n: number | null) => formatNumberFa(n);

/** «۳۲ / ۴۰» with the status colour of the metric. */
function Against({ m, unit = "" }: { m: Metric; unit?: string }) {
  return (
    <Badge tone={m.tone === "neutral" ? "info" : m.tone}>
      {fa(m.actual)}
      {unit}
      {m.target !== null ? ` / ${fa(m.target)}${unit}` : ""}
    </Badge>
  );
}

const columns: ColumnDef<HoldingRow, unknown>[] = [
  { accessorKey: "name", header: "هلدینگ", meta: { primary: true } },
  {
    accessorKey: "population",
    header: "جامعه",
    cell: ({ row }) => fa(row.original.population),
    meta: { className: "tabular-nums" },
  },
  {
    accessorKey: "participants",
    header: "شرکت‌کننده",
    cell: ({ row }) => fa(row.original.participants),
    meta: { className: "tabular-nums" },
  },
  {
    id: "participation",
    header: "مشارکت",
    accessorFn: (r) => r.participation.actual,
    cell: ({ row }) => <Against m={row.original.participation} unit="٪" />,
    meta: { csv: (r) => String(r.participation.actual) },
  },
  {
    accessorKey: "hours",
    header: "نفر-ساعت",
    cell: ({ row }) => fa(row.original.hours),
    meta: { className: "tabular-nums" },
  },
  {
    id: "perPerson",
    header: "سرانه‌ی ساعت",
    accessorFn: (r) => r.perPerson.actual,
    cell: ({ row }) => <Against m={row.original.perPerson} />,
    meta: { csv: (r) => String(r.perPerson.actual) },
  },
];

const details: DataTableDetails<HoldingRow> = {
  title: (r) => r.name,
  description: () => "عملکرد آموزش در برابر هدف سال",
  render: (r) => (
    <DetailList
      items={[
        { label: "جامعه‌ی هدف", value: `${fa(r.population)} نفر` },
        { label: "شرکت‌کنندگان", value: `${fa(r.participants)} نفر` },
        {
          label: "درصد مشارکت / هدف",
          value: `${fa(r.participation.actual)}٪ / ${r.participation.target === null ? "—" : `${fa(r.participation.target)}٪`}`,
        },
        { label: "نفر-ساعت تحقق‌یافته", value: fa(r.hours) },
        {
          label: "سرانه / هدف",
          value: `${fa(r.perPerson.actual)} / ${r.perPerson.target === null ? "—" : fa(r.perPerson.target)} ساعت`,
        },
        { label: "تحقق سرانه", value: r.perPerson.percent === null ? "—" : `${fa(r.perPerson.percent)}٪` },
      ]}
    />
  ),
};

export function HoldingsTable({ rows }: { rows: HoldingRow[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      exportName="learning-holdings"
      getRowId={(r) => r.id}
      emptyMessage="جامعه‌ی هدفی ثبت نشده است"
    />
  );
}
