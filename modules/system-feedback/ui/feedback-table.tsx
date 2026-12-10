"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/ui/data-table";
import { DetailList } from "@/components/ui/layout";
import { formatDateTimeFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { processQuestions, questionKeys, type FeedbackRow } from "../schema";
import { summarizeScores } from "../score-summary";

const stars = (n: number) => (
  <span aria-label={`${toPersianDigits(n)} از ۵`} className="text-warning">
    {"★".repeat(n)}
    <span className="text-muted-foreground">{"☆".repeat(5 - n)}</span>
  </span>
);

const columns: ColumnDef<FeedbackRow, unknown>[] = [
  { accessorKey: "fullName", header: "کاربر", meta: { primary: true } },
  { accessorKey: "roleName", header: "نقش" },
  {
    accessorKey: "rating",
    header: "امتیاز",
    cell: ({ row }) => stars(row.original.rating),
    meta: { csv: (r) => String(r.rating) },
  },
  {
    accessorKey: "comment",
    header: "توضیح",
    cell: ({ row }) => <span className="line-clamp-2 max-w-md">{row.original.comment ?? "—"}</span>,
  },
  {
    id: "updatedAt",
    header: "آخرین ثبت",
    accessorFn: (r) => r.updatedAt,
    cell: ({ row }) => formatDateTimeFa(row.original.updatedAt),
    meta: { csv: (r) => formatDateTimeFa(r.updatedAt) },
  },
];

/** Every account's opinion (admin.system_feedback only, D-1707). */
export function FeedbackTable({ rows }: { rows: FeedbackRow[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      rowNumbers
      exportName="system-feedback"
      emptyMessage="هنوز نظری ثبت نشده است."
      details={{
        title: (r) => r.fullName,
        description: (r) => r.roleName,
        render: (r) => (
          <DetailList
            items={[
              { label: "موبایل", value: <span dir="ltr">{r.mobile}</span> },
              { label: "امتیاز کلی به سامانه", value: stars(r.rating) },
              {
                label: "میانگین امتیاز به خدمات مرکز",
                value: summarizeScores(Object.values(r.answers)).label,
              },
              ...questionKeys.flatMap((key) => {
                const answer = r.answers[key];
                return answer ? [{ label: processQuestions[key], value: stars(Number(answer)) }] : [];
              }),
              { label: "توضیح", value: <span className="whitespace-pre-line">{r.comment ?? "—"}</span> },
              { label: "اولین ثبت", value: formatDateTimeFa(r.createdAt) },
              { label: "آخرین تغییر", value: formatDateTimeFa(r.updatedAt) },
            ]}
          />
        ),
      }}
    />
  );
}
