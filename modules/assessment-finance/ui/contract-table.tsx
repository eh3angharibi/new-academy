"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { RowActions } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { EditIcon } from "@/components/ui/icons";
import { Badge, DetailList } from "@/components/ui/layout";
import { formatDateFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { AC_HREF } from "@/modules/assessment-centers/kinds";
import { CONTRACTS_API, CONTRACTS_HREF, contractFileHref, contractStatusOf, formatMoney } from "../kinds";
import type { ContractDto } from "../schema";

export const contractStatusBadge = (status: string, label: string) => (
  <Badge tone={contractStatusOf(status).tone}>{label}</Badge>
);

const period = (r: Pick<ContractDto, "startDate" | "endDate">) =>
  r.startDate || r.endDate ? `${formatDateFa(r.startDate) || "—"} تا ${formatDateFa(r.endDate) || "—"}` : "—";

const columns: ColumnDef<ContractDto, unknown>[] = [
  { accessorKey: "number", header: "شماره", meta: { primary: true, className: "whitespace-nowrap" } },
  { accessorKey: "title", header: "عنوان" },
  { accessorKey: "provider", header: "طرف قرارداد" },
  {
    accessorKey: "statusLabel",
    header: "وضعیت",
    cell: ({ row }) => contractStatusBadge(row.original.status, row.original.statusLabel),
  },
  {
    accessorKey: "totalAmount",
    header: "مبلغ کل",
    cell: ({ row }) => formatMoney(row.original.totalAmount, row.original.currency),
    meta: { className: "tabular-nums whitespace-nowrap", csv: (r) => `${r.totalAmount} ${r.currency}` },
  },
  {
    id: "centers",
    header: "کانون‌ها",
    accessorFn: (r) => r.centers.length,
    cell: ({ row }) => toPersianDigits(row.original.centers.length),
    meta: { className: "tabular-nums" },
  },
  {
    accessorKey: "unallocated",
    header: "تخصیص‌نیافته به کانون",
    cell: ({ row }) =>
      row.original.unallocated === 0 ? (
        "—"
      ) : (
        <Badge tone="warning">{formatMoney(row.original.unallocated, row.original.currency)}</Badge>
      ),
    meta: { className: "tabular-nums whitespace-nowrap", csv: (r) => String(r.unallocated) },
  },
  {
    id: "actions",
    header: "عملیات",
    enableSorting: false,
    meta: { csv: false },
    cell: ({ row }) => (
      <RowActions
        baseHref={CONTRACTS_HREF}
        apiUrl={CONTRACTS_API}
        id={row.original.id}
        what={`قرارداد «${row.original.number}»`}
        canView={false}
      />
    ),
  },
];

const details: DataTableDetails<ContractDto> = {
  title: (r) => `${r.number} — ${r.title}`,
  description: (r) => `${r.provider} · ${r.statusLabel}`,
  render: (r) => (
    <div className="flex flex-col gap-4">
      <DetailList
        items={[
          { label: "مبلغ کل", value: formatMoney(r.totalAmount, r.currency) },
          { label: "دوره", value: period(r) },
          { label: "تخصیص‌نیافته به کانون", value: formatMoney(r.unallocated, r.currency) },
          { label: "هزینه‌های ثبت‌شده زیر این قرارداد", value: toPersianDigits(r.costCount) },
        ]}
      />
      <div className="flex flex-col gap-1 text-sm">
        <span className="text-xs text-muted-foreground">کانون‌های تحت پوشش و سهم هر کانون</span>
        {r.centers.length ? (
          <ul className="list-disc ps-5">
            {r.centers.map((c) => (
              <li key={c.centerId}>
                <Link className="text-primary hover:underline" href={`${AC_HREF}/${c.centerId}`}>
                  {c.code} — {c.title}
                </Link>
                : {formatMoney(c.amount, r.currency)}
                {c.basis ? ` (${c.basis})` : ""}
              </li>
            ))}
          </ul>
        ) : (
          <span>به کانونی وصل نیست.</span>
        )}
      </div>
      {r.files.length > 0 && (
        <div className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-muted-foreground">فایل‌ها</span>
          <ul className="list-disc ps-5">
            {r.files.map((f) => (
              <li key={f.id}>
                <a className="text-primary hover:underline" href={contractFileHref(r.id, f.id)}>
                  {f.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      {r.description && <p className="whitespace-pre-line text-sm leading-7">{r.description}</p>}
    </div>
  ),
  footer: (r) => (
    <LinkButton href={`${CONTRACTS_HREF}/${r.id}/edit`} icon={<EditIcon />}>
      ویرایش
    </LinkButton>
  ),
};

export function ContractTable({ rows }: { rows: ContractDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="assessment-contracts"
      getRowId={(r) => r.id}
      emptyMessage="هنوز قراردادی ثبت نشده است"
    />
  );
}
