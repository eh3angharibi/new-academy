"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { AddIcon, EditIcon } from "@/components/ui/icons";
import { ActiveBadge } from "@/components/ui/layout";
import { toPersianDigits } from "@/lib/normalize";
import { RUNS_HREF } from "@/modules/learning-runs/kinds";
import { COURSES_API, COURSES_HREF } from "../kinds";
import type { LearningCourseDto } from "../schema";
import { CourseSummary, audienceText, deliveryBadge, hoursText, typeBadge } from "./course-parts";

const columns: ColumnDef<LearningCourseDto, unknown>[] = [
  { accessorKey: "title", header: "دوره", meta: { primary: true } },
  { accessorKey: "code", header: "کد", meta: { className: "whitespace-nowrap", csv: (r) => r.code ?? "" } },
  {
    accessorKey: "learningType",
    header: "نوع یادگیری",
    cell: ({ row }) => typeBadge(row.original),
    meta: { csv: (r) => r.learningTypeLabel },
  },
  {
    accessorKey: "delivery",
    header: "شیوه‌ی ارائه",
    cell: ({ row }) => deliveryBadge(row.original),
    meta: { csv: (r) => r.deliveryLabel },
  },
  {
    accessorKey: "durationHours",
    header: "مدت",
    cell: ({ row }) => hoursText(row.original),
    meta: { className: "whitespace-nowrap tabular-nums", csv: (r) => String(r.durationHours) },
  },
  {
    id: "audience",
    header: "مخاطب",
    accessorFn: (r) => audienceText(r),
    cell: ({ row }) => <span className="text-muted-foreground">{audienceText(row.original)}</span>,
  },
  {
    id: "competencies",
    header: "شایستگی‌های هدف",
    accessorFn: (r) => r.competencies.length,
    cell: ({ row }) => toPersianDigits(row.original.competencies.length),
    meta: { className: "tabular-nums", csv: (r) => r.competencies.map((c) => c.name).join(" | ") },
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
        baseHref={COURSES_HREF}
        apiUrl={COURSES_API}
        id={row.original.id}
        what={`دوره‌ی «${row.original.title}»`}
        canView={false}
      />
    ),
  },
];

const details: DataTableDetails<LearningCourseDto> = {
  title: (c) => c.title,
  description: (c) => `${c.learningTypeLabel} · ${c.deliveryLabel} · ${hoursText(c)}`,
  render: (c) => <CourseSummary c={c} />,
  footer: (c) => (
    <>
      {c.isActive && (
        <LinkButton href={`${RUNS_HREF}/new?course=${c.id}`} variant="outline" icon={<AddIcon />}>
          اجرای جدید
        </LinkButton>
      )}
      <LinkButton href={`${COURSES_HREF}/${c.id}/edit`} icon={<EditIcon />}>
        ویرایش
      </LinkButton>
    </>
  ),
};

export function CourseTable({ rows }: { rows: LearningCourseDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="learning-courses"
      getRowId={(r) => r.id}
      emptyMessage="هنوز دوره‌ای در این دسته تعریف نشده است"
    />
  );
}
