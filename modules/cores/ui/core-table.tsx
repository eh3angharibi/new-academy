"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { ViewIcon } from "@/components/ui/icons";
import { ActiveBadge, DetailList } from "@/components/ui/layout";
import { toPersianDigits } from "@/lib/normalize";
import { CORES_API, CORES_HREF } from "../kinds";
import type { CoreDto } from "../schema";

const num = (n: number) => toPersianDigits(n);

const columns: ColumnDef<CoreDto, unknown>[] = [
  { accessorKey: "title", header: "هسته", meta: { primary: true } },
  { id: "family", header: "گروه شغلی", accessorFn: (r) => r.family.name },
  { accessorKey: "levelLabel", header: "سطح" },
  {
    id: "members",
    header: "اعضای فعال",
    accessorFn: (r) => r.stats.members,
    cell: ({ row }) => num(row.original.stats.members),
    meta: { className: "tabular-nums" },
  },
  {
    id: "programs",
    header: "برنامه‌های برگزارشده",
    accessorFn: (r) => r.stats.programsHeld,
    cell: ({ row }) => num(row.original.stats.programsHeld),
    meta: { className: "tabular-nums" },
  },
  {
    id: "proposals",
    header: "پیشنهادهای تأییدشده",
    accessorFn: (r) => r.stats.proposalsApproved,
    cell: ({ row }) => num(row.original.stats.proposalsApproved),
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
        baseHref={CORES_HREF}
        apiUrl={CORES_API}
        id={row.original.id}
        what={`«${row.original.title}»`}
      />
    ),
  },
];

const details: DataTableDetails<CoreDto> = {
  title: (c) => c.title,
  description: (c) => `${c.family.name} · ${c.levelLabel}`,
  render: (c) => (
    <div className="flex flex-col gap-4">
      <DetailList
        items={[
          { label: "دبیر", value: c.secretary },
          { label: "اعضای فعال", value: num(c.stats.members) },
          { label: "برنامه‌های برگزارشده", value: num(c.stats.programsHeld) },
          { label: "پیشنهادهای تأییدشده", value: num(c.stats.proposalsApproved) },
          { label: "وضعیت", value: <ActiveBadge active={c.isActive} /> },
        ]}
      />
      {c.description && <p className="whitespace-pre-line text-sm leading-7">{c.description}</p>}
    </div>
  ),
  footer: (c) => (
    <LinkButton href={`${CORES_HREF}/${c.id}`} icon={<ViewIcon />}>
      صفحه‌ی هسته
    </LinkButton>
  ),
};

export function CoreTable({ rows }: { rows: CoreDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="expert-cores"
      getRowId={(r) => r.id}
      emptyMessage="هنوز هسته‌ای نیست؛ با صدور اولین گواهینامه‌ی هر گروه، هسته‌ی آن خودکار ساخته می‌شود"
    />
  );
}
