"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { LinkButton } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { ViewIcon } from "@/components/ui/icons";
import { Badge, type BadgeTone, DetailList } from "@/components/ui/layout";
import { formatDateTimeFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import type { MessageRow } from "../schema";

const status = (m: MessageRow) => (
  <span className="flex flex-wrap items-center gap-1">
    <Badge tone={m.statusTone as BadgeTone}>{m.statusLabel}</Badge>
    {m.newReply && <Badge tone="primary">پاسخ تازه</Badge>}
  </span>
);

/**
 * Message threads: the person's own (`view="author"`) or the inbox (`view="inbox"`, with the
 * sender). Clicking the subject opens the details popup (D-507); the thread has its own page.
 */
export function MessageTable({
  rows,
  view,
  hrefBase,
}: {
  rows: MessageRow[];
  view: "author" | "inbox";
  hrefBase: string;
}) {
  const columns: ColumnDef<MessageRow, unknown>[] = [
    { accessorKey: "subject", header: "موضوع", meta: { primary: true } },
    ...(view === "inbox"
      ? ([
          {
            id: "sender",
            header: "فرستنده",
            accessorFn: (r) => r.sender?.fullName ?? "",
            cell: ({ row }) => (
              <span>
                {row.original.sender?.fullName}
                {!row.original.sender?.person && (
                  <span className="block text-xs text-warning">بدون پرونده‌ی متصل</span>
                )}
              </span>
            ),
          },
        ] satisfies ColumnDef<MessageRow, unknown>[])
      : []),
    {
      id: "status",
      header: "وضعیت",
      accessorFn: (r) => r.statusLabel,
      cell: ({ row }) => status(row.original),
      meta: { csv: (r) => r.statusLabel },
    },
    {
      id: "lastActivityAt",
      header: "آخرین تغییر",
      accessorFn: (r) => r.lastActivityAt,
      cell: ({ row }) => formatDateTimeFa(row.original.lastActivityAt),
      meta: { csv: (r) => formatDateTimeFa(r.lastActivityAt) },
    },
    {
      id: "actions",
      header: "عملیات",
      enableSorting: false,
      meta: { csv: false },
      cell: ({ row }) => (
        <LinkButton
          href={`${hrefBase}/${row.original.id}`}
          variant="ghost"
          size="icon"
          aria-label={`گفت‌وگوی «${row.original.subject}»`}
          title="نمایش گفت‌وگو"
        >
          <ViewIcon />
        </LinkButton>
      ),
    },
  ];
  return (
    <DataTable
      columns={columns}
      data={rows}
      rowNumbers
      emptyMessage={view === "author" ? "هنوز پیامی نفرستاده‌اید." : "پیامی دریافت نشده است."}
      details={{
        title: (m) => m.subject,
        render: (m) => (
          <DetailList
            items={[
              ...(m.sender
                ? [
                    { label: "فرستنده", value: m.sender.fullName },
                    { label: "موبایل", value: <span dir="ltr">{m.sender.mobile}</span> },
                    { label: "پرونده‌ی متصل", value: m.sender.person ?? "ندارد" },
                  ]
                : []),
              { label: "وضعیت", value: status(m) },
              { label: "تاریخ ثبت", value: formatDateTimeFa(m.createdAt) },
              { label: "آخرین تغییر", value: formatDateTimeFa(m.lastActivityAt) },
              { label: "تعداد متن‌ها", value: toPersianDigits(m.posts) },
            ]}
          />
        ),
        footer: (m) => (
          <LinkButton href={`${hrefBase}/${m.id}`} icon={<ViewIcon />}>
            نمایش گفت‌وگو
          </LinkButton>
        ),
      }}
    />
  );
}
