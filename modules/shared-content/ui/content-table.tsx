"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { ViewIcon } from "@/components/ui/icons";
import { DetailList } from "@/components/ui/layout";
import { formatDateFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { CONTENT_HREF } from "../kinds";
import type { ContentDto } from "../schema";
import { ContentStatusBadge } from "./content-parts";

const columns: ColumnDef<ContentDto, unknown>[] = [
  { accessorKey: "title", header: "عنوان", meta: { primary: true } },
  { accessorKey: "kindLabel", header: "نوع" },
  { accessorKey: "category", header: "دسته", cell: ({ row }) => row.original.category ?? "—" },
  {
    id: "status",
    header: "وضعیت",
    accessorFn: (r) => r.statusLabel,
    cell: ({ row }) => <ContentStatusBadge status={row.original.status} />,
  },
  { accessorKey: "audienceSummary", header: "مخاطبان" },
  {
    accessorKey: "publishedOn",
    header: "تاریخ انتشار",
    cell: ({ row }) => formatDateFa(row.original.publishedOn),
    meta: { csv: (r) => formatDateFa(r.publishedOn) },
  },
  {
    id: "downloads",
    header: "دانلود / مشاهده",
    accessorFn: (r) => r.stats.downloads,
    cell: ({ row }) =>
      `${toPersianDigits(row.original.stats.downloads)} / ${toPersianDigits(row.original.stats.views)}`,
    meta: { className: "tabular-nums" },
  },
];

const details: DataTableDetails<ContentDto> = {
  title: (c) => c.title,
  description: (c) => `${c.kindLabel}${c.issueNo ? ` · شماره‌ی ${c.issueNo}` : ""}`,
  render: (c) => (
    <div className="flex flex-col gap-4">
      <DetailList
        items={[
          { label: "وضعیت", value: <ContentStatusBadge status={c.status} /> },
          { label: "مخاطبان", value: c.audienceSummary },
          { label: "نویسنده", value: c.author },
          { label: "ناشر", value: c.publisher },
          { label: "تاریخ انتشار", value: c.publishedOn ? formatDateFa(c.publishedOn) : null },
          { label: "فایل", value: c.file?.name ?? (c.externalUrl ? "لینک بیرونی" : null) },
          {
            label: "دانلود / مشاهده",
            value: `${toPersianDigits(c.stats.downloads)} / ${toPersianDigits(c.stats.views)}`,
          },
        ]}
      />
      {c.summary && <p className="whitespace-pre-line text-sm leading-7">{c.summary}</p>}
    </div>
  ),
  footer: (c) => (
    <LinkButton href={`${CONTENT_HREF}/${c.id}`} icon={<ViewIcon />}>
      صفحه‌ی محتوا
    </LinkButton>
  ),
};

export function ContentTable({ rows }: { rows: ContentDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="shared-content"
      getRowId={(r) => r.id}
      emptyMessage="محتوایی در این فهرست نیست"
    />
  );
}
