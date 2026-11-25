"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { ViewIcon } from "@/components/ui/icons";
import { ActiveBadge, DetailList } from "@/components/ui/layout";
import { toPersianDigits } from "@/lib/normalize";
import { PATHS_API, PATHS_HREF } from "@/modules/learning-plans/kinds";
import type { PathDto, PathPersonRow } from "../schema";
import { PathSummary, ProgressBar, scopeText } from "./path-parts";

const pathColumns: ColumnDef<PathDto, unknown>[] = [
  { accessorKey: "name", header: "مسیر", meta: { primary: true } },
  { id: "scope", header: "دامنه", accessorFn: (p) => scopeText(p) },
  {
    id: "stages",
    header: "مراحل",
    accessorFn: (p) => p.stages.length,
    cell: ({ row }) => toPersianDigits(row.original.stages.length),
  },
  {
    id: "courses",
    header: "دوره‌ها",
    accessorFn: (p) => p.steps.length,
    cell: ({ row }) => toPersianDigits(row.original.steps.length),
    meta: { csv: (p) => p.steps.map((s) => `${s.stage}:${s.title}`).join(" | ") },
  },
  {
    accessorKey: "isActive",
    header: "وضعیت",
    cell: ({ row }) => <ActiveBadge active={row.original.isActive} />,
    meta: { csv: (p) => (p.isActive ? "فعال" : "غیرفعال") },
  },
  {
    id: "actions",
    header: "عملیات",
    enableSorting: false,
    meta: { csv: false },
    cell: ({ row }) => (
      <RowActions
        baseHref={PATHS_HREF}
        apiUrl={PATHS_API}
        id={row.original.id}
        what={`مسیر «${row.original.name}»`}
      />
    ),
  },
];

const pathDetails: DataTableDetails<PathDto> = {
  title: (p) => p.name,
  description: (p) => scopeText(p),
  render: (p) => <PathSummary p={p} />,
  footer: (p) => (
    <LinkButton href={`${PATHS_HREF}/${p.id}`} icon={<ViewIcon />}>
      افراد مشمول و پیشرفت
    </LinkButton>
  ),
};

export function PathTable({ rows }: { rows: PathDto[] }) {
  return (
    <DataTable
      columns={pathColumns}
      data={rows}
      details={pathDetails}
      rowNumbers
      exportName="learning-paths"
      getRowId={(p) => p.id}
      emptyMessage="هنوز مسیر یادگیری تعریف نشده است"
    />
  );
}

const tone = (n: number) => (n >= 100 ? "success" : n >= 50 ? "primary" : n > 0 ? "warning" : "danger");

const peopleColumns: ColumnDef<PathPersonRow, unknown>[] = [
  { accessorKey: "fullName", header: "نام", meta: { primary: true } },
  { accessorKey: "jobTitle", header: "سمت جاری" },
  { accessorKey: "levelLabel", header: "سطح" },
  { accessorKey: "holding", header: "هلدینگ", meta: { csv: (r) => r.holding ?? "" } },
  {
    id: "progress",
    header: "پیشرفت",
    accessorFn: (r) => r.progress.percent,
    cell: ({ row }) => (
      <div className="flex min-w-32 items-center gap-2">
        <ProgressBar value={row.original.progress.percent} tone={tone(row.original.progress.percent)} />
        <span className="text-xs tabular-nums">{toPersianDigits(row.original.progress.percent)}٪</span>
      </div>
    ),
    meta: { csv: (r) => String(r.progress.percent) },
  },
  {
    id: "stage",
    header: "مرحله‌ی جاری",
    accessorFn: (r) => r.progress.currentStage ?? 99,
    cell: ({ row }) =>
      row.original.progress.currentStage === null
        ? "تکمیل"
        : toPersianDigits(row.original.progress.currentStage),
    meta: { csv: (r) => (r.progress.currentStage === null ? "تکمیل" : String(r.progress.currentStage)) },
  },
  {
    id: "next",
    header: "قدم بعد",
    accessorFn: (r) => r.next.join("، "),
    cell: ({ row }) => <span className="text-muted-foreground">{row.original.next.join("، ") || "—"}</span>,
  },
];

const peopleDetails: DataTableDetails<PathPersonRow> = {
  title: (r) => r.fullName,
  description: (r) => `${r.jobTitle} · ${r.levelLabel}`,
  render: (r) => (
    <DetailList
      items={[
        { label: "کد ملی", value: r.nationalId && toPersianDigits(r.nationalId) },
        { label: "هلدینگ", value: r.holding },
        {
          label: "دوره‌های الزامی گذرانده",
          value: `${toPersianDigits(r.progress.requiredDone)} از ${toPersianDigits(r.progress.requiredTotal)}`,
        },
        { label: "پیشرفت", value: `${toPersianDigits(r.progress.percent)}٪` },
        { label: "قدم بعد", value: r.next.join("، ") || "مسیر کامل شده است" },
      ]}
    />
  ),
};

export function PathPeopleTable({ rows }: { rows: PathPersonRow[] }) {
  return (
    <DataTable
      columns={peopleColumns}
      data={rows}
      details={peopleDetails}
      rowNumbers
      exportName="learning-path-people"
      getRowId={(r) => r.id}
      emptyMessage="کسی با سمت جاری در دامنه‌ی این مسیر نیست (انتصاب‌ها را بررسی کنید)"
    />
  );
}
