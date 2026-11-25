"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useMemo } from "react";
import { RowActions } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { EditIcon, OrgIcon } from "@/components/ui/icons";
import { Badge, DetailList } from "@/components/ui/layout";
import { formatDateTimeFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { levelBadge } from "@/modules/job-titles/ui/job-title-table";
import { POSTS_API, STRUCTURE_HREF, structureHref } from "@/modules/positions/paths";
import type { WorkPostDto } from "../schema";

const status = (active: boolean) =>
  active ? <Badge tone="success">فعال</Badge> : <Badge tone="danger">غیرفعال</Badge>;

const details: DataTableDetails<WorkPostDto> = {
  title: (p) => p.jobTitleName,
  description: (p) => p.orgUnitPath.join(" / "),
  render: (p) => (
    <DetailList
      items={[
        { label: "محل در سازمان", value: p.orgUnitPath.join(" / ") },
        { label: "گروه شغلی", value: p.familyName },
        { label: "سطح", value: levelBadge(p) },
        { label: "ظرفیت", value: `${toPersianDigits(p.capacity)} نفر` },
        {
          label: "متصدیان فعلی",
          value: p.occupants.length ? p.occupants.join("، ") : "صندلی خالی است",
        },
        { label: "سمت هدف", value: p.isTarget ? <Badge tone="warning">سمت هدف</Badge> : "خیر" },
        { label: "کد پست", value: p.code && <span dir="ltr">{p.code}</span> },
        { label: "وضعیت", value: status(p.isActive) },
        { label: "توضیحات", value: p.notes },
        { label: "آخرین ویرایش", value: formatDateTimeFa(p.updatedAt) },
      ]}
    />
  ),
  footer: (p) => (
    <>
      <LinkButton href={structureHref(p.orgUnitId)} variant="outline" icon={<OrgIcon />}>
        رفتن به واحد
      </LinkButton>
      <LinkButton href={`${STRUCTURE_HREF}/posts/${p.id}/edit`} icon={<EditIcon />}>
        ویرایش
      </LinkButton>
    </>
  ),
};

/** Posts of one unit, or of the whole organisation when `showUnit` (adds the location column). */
export function WorkPostTable({ rows, showUnit = false }: { rows: WorkPostDto[]; showUnit?: boolean }) {
  const columns = useMemo<ColumnDef<WorkPostDto, unknown>[]>(
    () => [
      { accessorKey: "jobTitleName", header: "عنوان شغل", meta: { primary: true } },
      ...(showUnit
        ? [
            {
              id: "place",
              accessorFn: (r: WorkPostDto) => r.orgUnitPath.join(" / "),
              header: "محل در سازمان",
            } satisfies ColumnDef<WorkPostDto, unknown>,
          ]
        : []),
      { accessorKey: "familyName", header: "گروه شغلی" },
      {
        accessorKey: "level",
        header: "سطح",
        cell: ({ row }) => levelBadge(row.original),
        meta: { csv: (r) => r.levelLabel },
      },
      {
        accessorKey: "capacity",
        header: "ظرفیت",
        cell: ({ row }) => toPersianDigits(row.original.capacity),
        meta: { className: "tabular-nums" },
      },
      {
        id: "occupancy",
        accessorFn: (r: WorkPostDto) => r.occupants.length,
        header: "اشغال",
        cell: ({ row }) => {
          const p = row.original;
          const full = p.occupants.length >= p.capacity;
          return (
            <Badge tone={p.occupants.length === 0 ? "neutral" : full ? "success" : "info"}>
              {toPersianDigits(p.occupants.length)} از {toPersianDigits(p.capacity)}
            </Badge>
          );
        },
        meta: { csv: (r: WorkPostDto) => `${r.occupants.length}/${r.capacity}` },
      },
      {
        accessorKey: "isTarget",
        header: "سمت هدف",
        cell: ({ row }) => (row.original.isTarget ? <Badge tone="warning">سمت هدف</Badge> : "—"),
        meta: { csv: (r) => (r.isTarget ? "بله" : "خیر") },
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
            baseHref={`${STRUCTURE_HREF}/posts`}
            apiUrl={POSTS_API}
            id={row.original.id}
            what={`پست «${row.original.displayLabel}»`}
            canView={false}
          />
        ),
      },
    ],
    [showUnit],
  );
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="work-posts"
      getRowId={(r) => r.id}
      emptyMessage="در این واحد هنوز پستی تعریف نشده است"
    />
  );
}
