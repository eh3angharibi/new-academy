"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { ViewIcon } from "@/components/ui/icons";
import { DetailList } from "@/components/ui/layout";
import { formatDateFa } from "@/lib/date-fa";
import { CERTS_HREF } from "../kinds";
import type { CertificateDto } from "../schema";
import { CertStateBadge, ValidityText } from "./cert-parts";

const columns: ColumnDef<CertificateDto, unknown>[] = [
  { id: "person", header: "دارنده", accessorFn: (r) => r.person.fullName, meta: { primary: true } },
  {
    accessorKey: "number",
    header: "شماره",
    cell: ({ row }) => <span dir="ltr">{row.original.number ?? "—"}</span>,
    meta: { className: "tabular-nums" },
  },
  { id: "family", header: "گروه شغلی", accessorFn: (r) => r.family.name },
  { accessorKey: "levelLabel", header: "سطح" },
  {
    id: "state",
    header: "وضعیت",
    accessorFn: (r) => r.stateLabel,
    cell: ({ row }) => <CertStateBadge cert={row.original} />,
  },
  {
    accessorKey: "issuedAt",
    header: "صدور",
    cell: ({ row }) => formatDateFa(row.original.issuedAt),
    meta: { csv: (r) => formatDateFa(r.issuedAt) },
  },
  {
    accessorKey: "expiresAt",
    header: "اعتبار تا",
    cell: ({ row }) => <ValidityText cert={row.original} />,
    meta: { csv: (r) => formatDateFa(r.expiresAt) },
  },
];

const details: DataTableDetails<CertificateDto> = {
  title: (c) => c.person.fullName,
  description: (c) => `${c.family.name} · سطح ${c.levelLabel}`,
  render: (c) => (
    <DetailList
      items={[
        { label: "شماره", value: c.number ? <span dir="ltr">{c.number}</span> : null },
        { label: "وضعیت", value: <CertStateBadge cert={c} /> },
        { label: "صدور", value: c.issuedAt ? formatDateFa(c.issuedAt) : null },
        { label: "اعتبار تا", value: c.expiresAt ? <ValidityText cert={c} /> : null },
        {
          label: "نتیجه‌ی کانون",
          value: c.candidate
            ? `${c.candidate.centerTitle} — ${c.candidate.recommendationLabel ?? "—"}`
            : null,
        },
        { label: "مصوبه", value: c.decision?.label },
        { label: "پایان", value: c.endedAt ? `${formatDateFa(c.endedAt)} — ${c.endReason ?? ""}` : null },
      ]}
    />
  ),
  footer: (c) => (
    <LinkButton href={`${CERTS_HREF}/${c.id}`} icon={<ViewIcon />}>
      پرونده‌ی گواهینامه
    </LinkButton>
  ),
};

export function CertificateTable({ rows }: { rows: CertificateDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="certificates"
      getRowId={(r) => r.id}
      emptyMessage="گواهینامه‌ای در این فهرست نیست"
    />
  );
}
