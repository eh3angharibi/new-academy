"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useMemo } from "react";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { EditIcon } from "@/components/ui/icons";
import { Badge, DetailList } from "@/components/ui/layout";
import { formatDateFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { candidateStatusOf } from "@/modules/assessment-centers/kinds";
import { costKindOf, costsHref, formatMoney } from "../kinds";
import type { PersonFinance } from "../rules";
import type { CostDto } from "../schema";

const moneyList = (rows: { currency: string; value: number }[]) =>
  rows.length ? rows.map((r) => formatMoney(r.value, r.currency)).join(" + ") : "—";

function costColumns(centerId: string): ColumnDef<CostDto, unknown>[] {
  return [
    {
      accessorKey: "title",
      header: "هزینه",
      meta: { primary: true },
      cell: ({ row }) => (
        <span className={row.original.status === "void" ? "line-through opacity-60" : undefined}>{row.original.title}</span>
      ),
    },
    {
      accessorKey: "kindLabel",
      header: "نوع",
      cell: ({ row }) => <Badge tone={costKindOf(row.original.kind).tone}>{row.original.kindLabel}</Badge>,
    },
    { accessorKey: "categoryLabel", header: "دسته" },
    {
      accessorKey: "amount",
      header: "مبلغ",
      cell: ({ row }) => formatMoney(row.original.amount, row.original.currency),
      meta: { className: "tabular-nums whitespace-nowrap", csv: (r) => `${r.amount} ${r.currency}` },
    },
    {
      id: "basis",
      header: "تخصیص",
      accessorFn: (r) => (r.kind === "direct" ? r.candidateName ?? "" : `${r.methodLabel} (${r.shares.length})`),
      cell: ({ row }) =>
        row.original.kind === "direct"
          ? row.original.candidateName
          : `${row.original.methodLabel} · ${toPersianDigits(row.original.shares.length)} نفر`,
    },
    { accessorKey: "contractNumber", header: "قرارداد", cell: ({ row }) => row.original.contractNumber ?? "—" },
    {
      accessorKey: "statusLabel",
      header: "وضعیت",
      cell: ({ row }) => (
        <Badge tone={row.original.status === "void" ? "danger" : "success"}>{row.original.statusLabel}</Badge>
      ),
    },
    {
      id: "actions",
      header: "عملیات",
      enableSorting: false,
      meta: { csv: false },
      cell: ({ row }) =>
        row.original.status === "void" ? null : (
          <LinkButton href={`${costsHref(centerId)}/${row.original.id}/edit`} variant="ghost" size="sm" icon={<EditIcon />}>
            ویرایش
          </LinkButton>
        ),
    },
  ];
}

function costDetails(centerId: string): DataTableDetails<CostDto> {
  return {
    title: (r) => r.title,
    description: (r) => `${r.kindLabel} · ${r.categoryLabel} · ${r.statusLabel}`,
    render: (r) => (
      <div className="flex flex-col gap-4">
        <DetailList
          items={[
            { label: "مبلغ", value: formatMoney(r.amount, r.currency) },
            { label: "تاریخ", value: formatDateFa(r.incurredOn) || "—" },
            { label: "قرارداد", value: r.contractNumber ?? "بدون قرارداد" },
            { label: "روش تخصیص", value: r.kind === "direct" ? "مستقیم به همین فرد" : r.methodLabel },
            ...(r.voidReason ? [{ label: "علت ابطال", value: r.voidReason }] : []),
          ]}
        />
        <div className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-muted-foreground">سهم افراد</span>
          {r.kind === "direct" ? (
            <span>
              {r.candidateName}: {formatMoney(r.amount, r.currency)}
            </span>
          ) : (
            <ul className="list-disc ps-5">
              {r.shares.map((s) => (
                <li key={s.candidateId}>
                  {s.fullName}: {formatMoney(s.computed, r.currency)} — {s.basis}
                </li>
              ))}
            </ul>
          )}
        </div>
        {r.note && <p className="whitespace-pre-line text-sm leading-7">{r.note}</p>}
      </div>
    ),
    footer: (r) =>
      r.status === "void" ? null : (
        <LinkButton href={`${costsHref(centerId)}/${r.id}/edit`} icon={<EditIcon />}>
          ویرایش
        </LinkButton>
      ),
  };
}

export function CostTable({ centerId, rows }: { centerId: string; rows: CostDto[] }) {
  const columns = useMemo(() => costColumns(centerId), [centerId]);
  const details = useMemo(() => costDetails(centerId), [centerId]);
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="center-costs"
      getRowId={(r) => r.id}
      emptyMessage="هنوز هزینه‌ای برای این کانون ثبت نشده است"
    />
  );
}

const personColumns: ColumnDef<PersonFinance, unknown>[] = [
  { accessorKey: "fullName", header: "شرکت‌کننده", meta: { primary: true } },
  { id: "status", header: "وضعیت در کانون", accessorFn: (r) => candidateStatusOf(r.status).label },
  {
    id: "direct",
    header: "هزینه‌ی مستقیم",
    accessorFn: (r) => r.totals.reduce((n, t) => n + t.direct, 0),
    cell: ({ row }) => moneyList(row.original.totals.filter((t) => t.direct).map((t) => ({ currency: t.currency, value: t.direct }))),
    meta: { className: "tabular-nums whitespace-nowrap" },
  },
  {
    id: "shared",
    header: "سهم هزینه‌ی مشترک",
    accessorFn: (r) => r.totals.reduce((n, t) => n + t.shared, 0),
    cell: ({ row }) => moneyList(row.original.totals.filter((t) => t.shared).map((t) => ({ currency: t.currency, value: t.shared }))),
    meta: { className: "tabular-nums whitespace-nowrap" },
  },
  {
    id: "total",
    header: "جمع هزینه‌ی فرد",
    accessorFn: (r) => r.totals.reduce((n, t) => n + t.total, 0),
    cell: ({ row }) => (
      <strong>{moneyList(row.original.totals.map((t) => ({ currency: t.currency, value: t.total })))}</strong>
    ),
    meta: { className: "tabular-nums whitespace-nowrap" },
  },
];

const personDetails: DataTableDetails<PersonFinance> = {
  title: (r) => r.fullName,
  description: () => "اجزای هزینه‌ی این فرد و مبنای محاسبه‌ی هرکدام",
  render: (r) =>
    r.lines.length ? (
      <ul className="flex flex-col gap-2 text-sm">
        {r.lines.map((l) => (
          <li key={l.costId} className="rounded-lg border border-border p-2">
            <div className="flex justify-between gap-2">
              <span>
                {l.title} <span className="text-xs text-muted-foreground">({costKindOf(l.kind).label})</span>
              </span>
              <strong className="tabular-nums">{formatMoney(l.amount, l.currency)}</strong>
            </div>
            <span className="text-xs text-muted-foreground">
              {l.basis} · از کل {formatMoney(l.costAmount, l.currency)}
            </span>
          </li>
        ))}
      </ul>
    ) : (
      <p className="text-sm text-muted-foreground">هزینه‌ای به این فرد منتسب نشده است.</p>
    ),
};

export function PeopleCostTable({ rows }: { rows: PersonFinance[] }) {
  return (
    <DataTable
      columns={personColumns}
      data={rows}
      details={personDetails}
      rowNumbers
      exportName="center-person-costs"
      getRowId={(r) => r.candidateId}
      emptyMessage="این کانون شرکت‌کننده‌ای ندارد"
    />
  );
}
