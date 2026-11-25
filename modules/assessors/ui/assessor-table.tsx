"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { EditIcon } from "@/components/ui/icons";
import { ActiveBadge, Badge, DetailList } from "@/components/ui/layout";
import { formatDateFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { ASSESSORS_API, ASSESSORS_HREF } from "@/modules/assessment-centers/kinds";
import type { AssessorDto } from "../schema";

const expertiseCell = (a: AssessorDto) => (
  <span className="inline-flex flex-wrap gap-1">
    {a.expertiseLabels.map((l) => (
      <Badge key={l}>{l}</Badge>
    ))}
    {a.psychPending && <Badge tone="warning">در انتظار تأیید کارگروه روانشناسی</Badge>}
  </span>
);

const columns: ColumnDef<AssessorDto, unknown>[] = [
  { accessorKey: "fullName", header: "ارزیاب", meta: { primary: true } },
  {
    accessorKey: "mobile",
    header: "موبایل",
    cell: ({ row }) => <span dir="ltr">{row.original.mobile ?? "—"}</span>,
    meta: { className: "tabular-nums" },
  },
  {
    id: "org",
    header: "سازمان",
    accessorFn: (r) => `${r.organization ?? ""}${r.isExternal ? " (خارجی)" : ""}`,
  },
  {
    id: "expertise",
    header: "حوزه‌ها",
    accessorFn: (r) => r.expertiseLabels.join("، "),
    cell: ({ row }) => expertiseCell(row.original),
  },
  {
    id: "centers",
    header: "کانون‌ها",
    accessorFn: (r) => r.stats.centers,
    cell: ({ row }) => toPersianDigits(row.original.stats.centers),
    meta: { className: "tabular-nums" },
  },
  {
    accessorKey: "isActive",
    header: "وضعیت",
    cell: ({ row }) => <ActiveBadge active={row.original.isActive} />,
    meta: { csv: (r) => (r.isActive ? "فعال" : "غیرفعال") },
  },
  {
    id: "actions",
    header: "عملیات",
    enableSorting: false,
    meta: { csv: false },
    cell: ({ row }) => (
      <RowActions
        baseHref={ASSESSORS_HREF}
        apiUrl={ASSESSORS_API}
        id={row.original.id}
        what={`ارزیاب «${row.original.fullName}»`}
        canView={false}
      />
    ),
  },
];

const details: DataTableDetails<AssessorDto> = {
  title: (a) => a.fullName,
  description: (a) => (a.isExternal ? "ارزیاب خارج از بنیاد" : "ارزیاب داخلی"),
  render: (a) => (
    <div className="flex flex-col gap-4">
      <DetailList
        items={[
          { label: "موبایل", value: a.mobile ? <span dir="ltr">{a.mobile}</span> : null },
          { label: "سازمان", value: a.organization },
          { label: "حوزه‌های ارزیابی", value: a.expertise.length ? expertiseCell(a) : null },
          {
            label: "تأیید کارگروه روانشناسی",
            value: a.psychApprovedAt ? formatDateFa(a.psychApprovedAt) : null,
          },
          {
            label: "حساب کاربری",
            value: a.user ? `${a.user.fullName} (${a.user.mobile})` : "ندارد",
          },
          { label: "پرونده در مرکز", value: a.person?.fullName ?? "ندارد" },
          {
            label: "سابقه",
            value: `${toPersianDigits(a.stats.centers)} کانون · ${toPersianDigits(a.stats.candidates)} شرکت‌کننده`,
          },
          { label: "وضعیت", value: <ActiveBadge active={a.isActive} /> },
        ]}
      />
      {a.notes && <p className="whitespace-pre-line text-sm leading-7">{a.notes}</p>}
    </div>
  ),
  footer: (a) => (
    <LinkButton href={`${ASSESSORS_HREF}/${a.id}/edit`} icon={<EditIcon />}>
      ویرایش
    </LinkButton>
  ),
};

export function AssessorTable({ rows }: { rows: AssessorDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="assessors"
      getRowId={(r) => r.id}
      emptyMessage="هنوز ارزیابی در بانک ثبت نشده است"
    />
  );
}
