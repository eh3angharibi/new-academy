"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { EditIcon } from "@/components/ui/icons";
import { ActiveBadge, DetailList } from "@/components/ui/layout";
import { toPersianDigits } from "@/lib/normalize";
import { TOOLS_API, TOOLS_HREF } from "@/modules/assessment-centers/kinds";
import type { AssessmentToolDto } from "../schema";

const durationText = (t: AssessmentToolDto) =>
  t.durationMinutes ? `${toPersianDigits(t.durationMinutes)} دقیقه` : "—";

const columns: ColumnDef<AssessmentToolDto, unknown>[] = [
  { accessorKey: "name", header: "ابزار / تمرین", meta: { primary: true } },
  { accessorKey: "methodLabel", header: "روش" },
  {
    id: "kind",
    header: "نوع",
    accessorFn: (r) => `${r.formatLabel}، ${r.difficultyLabel}`,
  },
  {
    id: "duration",
    header: "مدت",
    accessorFn: (r) => r.durationMinutes ?? 0,
    cell: ({ row }) => durationText(row.original),
    meta: { className: "tabular-nums whitespace-nowrap", csv: (r) => durationText(r) },
  },
  {
    id: "competencies",
    header: "شایستگی‌ها",
    accessorFn: (r) => r.competencies.length,
    cell: ({ row }) => toPersianDigits(row.original.competencies.length),
    meta: { className: "tabular-nums", csv: (r) => r.competencies.map((c) => c.name).join("، ") },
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
        baseHref={TOOLS_HREF}
        apiUrl={TOOLS_API}
        id={row.original.id}
        what={`ابزار «${row.original.name}»`}
        canView={false}
      />
    ),
  },
];

const details: DataTableDetails<AssessmentToolDto> = {
  title: (t) => t.name,
  description: (t) => `${t.methodLabel} · ${t.formatLabel} · ${t.difficultyLabel}`,
  render: (t) => (
    <div className="flex flex-col gap-4">
      <DetailList
        items={[
          { label: "روش", value: t.methodLabel },
          { label: "نوع اجرا", value: t.formatLabel },
          { label: "دشواری", value: t.difficultyLabel },
          { label: "مدت", value: durationText(t) },
          { label: "استفاده در کانون‌ها", value: toPersianDigits(t.stats.centers) },
          { label: "نارسایی‌های گزارش‌شده", value: toPersianDigits(t.stats.issues) },
          { label: "وضعیت", value: <ActiveBadge active={t.isActive} /> },
        ]}
      />
      <div className="text-sm">
        <span className="text-xs text-muted-foreground">شایستگی‌ها: </span>
        {t.competencies.length ? t.competencies.map((c) => c.name).join("، ") : "—"}
      </div>
      {t.description && <p className="whitespace-pre-line text-sm leading-7">{t.description}</p>}
    </div>
  ),
  footer: (t) => (
    <LinkButton href={`${TOOLS_HREF}/${t.id}/edit`} icon={<EditIcon />}>
      ویرایش
    </LinkButton>
  ),
};

export function AssessmentToolTable({ rows }: { rows: AssessmentToolDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="assessment-tools"
      getRowId={(r) => r.id}
      emptyMessage="هنوز ابزاری در بانک ثبت نشده است"
    />
  );
}
