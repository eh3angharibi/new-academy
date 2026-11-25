"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { EditIcon } from "@/components/ui/icons";
import { Badge, DetailList } from "@/components/ui/layout";
import { formatDateTimeFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { TITLES_API, TITLES_HREF } from "@/modules/positions/paths";
import type { JobTitleDto } from "../schema";

const status = (active: boolean) =>
  active ? <Badge tone="success">فعال</Badge> : <Badge tone="danger">غیرفعال</Badge>;

export const levelBadge = (t: { levelLabel: string; managerial: boolean }) => (
  <Badge tone={t.managerial ? "primary" : "neutral"}>{t.levelLabel}</Badge>
);

const columns: ColumnDef<JobTitleDto, unknown>[] = [
  { accessorKey: "name", header: "عنوان شغل", meta: { primary: true } },
  { accessorKey: "familyName", header: "گروه شغلی" },
  {
    accessorKey: "level",
    header: "سطح",
    cell: ({ row }) => levelBadge(row.original),
    meta: { csv: (r) => r.levelLabel },
  },
  {
    accessorKey: "postCount",
    header: "پست‌ها",
    cell: ({ row }) => toPersianDigits(row.original.postCount),
    meta: { className: "tabular-nums" },
  },
  {
    accessorKey: "seatCount",
    header: "ظرفیت کل",
    cell: ({ row }) => toPersianDigits(row.original.seatCount),
    meta: { className: "tabular-nums" },
  },
  {
    accessorKey: "isActive",
    header: "وضعیت",
    cell: ({ row }) => status(row.original.isActive),
    meta: { csv: (r) => (r.isActive ? "فعال" : "غیرفعال") },
  },
  {
    id: "actions",
    header: "عملیات",
    enableSorting: false,
    cell: ({ row }) => (
      <RowActions
        baseHref={TITLES_HREF}
        apiUrl={TITLES_API}
        id={row.original.id}
        what={`عنوان شغلی «${row.original.name}»`}
        canView={false}
      />
    ),
  },
];

const details: DataTableDetails<JobTitleDto> = {
  title: (t) => t.name,
  description: (t) => `${t.familyName} · ${t.levelLabel}`,
  render: (t) => (
    <div className="flex flex-col gap-4">
      <DetailList
        items={[
          { label: "گروه شغلی", value: t.familyName },
          { label: "سطح", value: levelBadge(t) },
          {
            label: "حداقل سابقه‌ی کار",
            value: t.minExperienceYears != null ? `${toPersianDigits(t.minExperienceYears)} سال` : null,
          },
          {
            label: "پست‌ها / ظرفیت کل",
            value: `${toPersianDigits(t.postCount)} / ${toPersianDigits(t.seatCount)}`,
          },
          { label: "وضعیت", value: status(t.isActive) },
          { label: "آخرین ویرایش", value: formatDateTimeFa(t.updatedAt) },
        ]}
      />
      {[
        ["شرح شغل", t.description],
        ["شرایط احراز", t.requirements],
      ].map(([label, text]) =>
        text ? (
          <section key={label}>
            <h3 className="mb-1 text-xs text-muted-foreground">{label}</h3>
            <p className="whitespace-pre-line text-sm leading-7">{text}</p>
          </section>
        ) : null,
      )}
    </div>
  ),
  footer: (t) => (
    <LinkButton href={`${TITLES_HREF}/${t.id}/edit`} icon={<EditIcon />}>
      ویرایش
    </LinkButton>
  ),
};

export function JobTitleTable({ rows }: { rows: JobTitleDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="job-titles"
      getRowId={(r) => r.id}
      emptyMessage="هنوز عنوان شغلی تعریف نشده است"
    />
  );
}
