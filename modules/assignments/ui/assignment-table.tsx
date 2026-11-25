"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { EditIcon, UserIcon } from "@/components/ui/icons";
import { Badge, CardTitle, DetailList } from "@/components/ui/layout";
import { formatDateFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { levelBadge } from "@/modules/job-titles/ui/job-title-table";
import { PEOPLE_HREF } from "@/modules/people/constants";
import { ASSIGNMENTS_API, ASSIGNMENTS_HREF, assignmentStatusOf } from "../constants";
import type { AssignmentDto } from "../schema";

export function AssignmentStatus({
  a,
}: {
  a: Pick<AssignmentDto, "status" | "needsApproval" | "isPrimary">;
}) {
  const s = assignmentStatusOf(a.status);
  return (
    <span className="flex flex-wrap gap-1">
      <Badge tone={s.tone}>{s.label}</Badge>
      {!a.isPrimary && <Badge tone="neutral">غیراصلی</Badge>}
      {a.needsApproval && a.status !== "ended" && <Badge tone="warning">در انتظار تأیید مرکز</Badge>}
    </span>
  );
}

const columns: ColumnDef<AssignmentDto, unknown>[] = [
  { accessorKey: "personName", header: "فرد", meta: { primary: true } },
  { accessorKey: "jobTitleName", header: "سمت" },
  { id: "place", accessorFn: (a) => a.orgUnitPath.slice(1).join(" / "), header: "محل در سازمان" },
  {
    accessorKey: "level",
    header: "سطح",
    cell: ({ row }) => levelBadge(row.original),
    meta: { csv: (a) => a.levelLabel },
  },
  {
    accessorKey: "entryPathName",
    header: "نحوه‌ی ورود",
    cell: ({ row }) => row.original.entryPathName ?? "—",
  },
  {
    accessorKey: "effectiveFrom",
    header: "از",
    cell: ({ row }) => formatDateFa(row.original.effectiveFrom),
    meta: { className: "tabular-nums", csv: (a) => formatDateFa(a.effectiveFrom) },
  },
  {
    accessorKey: "effectiveTo",
    header: "تا",
    cell: ({ row }) => formatDateFa(row.original.effectiveTo, "—"),
    meta: { className: "tabular-nums", csv: (a) => formatDateFa(a.effectiveTo, "") },
  },
  {
    accessorKey: "status",
    header: "وضعیت",
    cell: ({ row }) => <AssignmentStatus a={row.original} />,
    meta: { csv: (a) => assignmentStatusOf(a.status).label },
  },
  {
    id: "actions",
    header: "عملیات",
    enableSorting: false,
    cell: ({ row }) => (
      <RowActions
        baseHref={ASSIGNMENTS_HREF}
        apiUrl={ASSIGNMENTS_API}
        id={row.original.id}
        what={`انتصاب «${row.original.personName}» به «${row.original.jobTitleName}»`}
        canView={false}
      />
    ),
  },
];

const details: DataTableDetails<AssignmentDto> = {
  title: (a) => a.personName,
  description: (a) => a.postLabel,
  render: (a) => (
    <div className="flex flex-col gap-5">
      <section>
        <CardTitle>فرد</CardTitle>
        <DetailList
          items={[
            { label: "نام", value: a.personName },
            { label: "کد ملی", value: a.personNationalId && <span dir="ltr">{a.personNationalId}</span> },
            { label: "ردیف پروفایل", value: toPersianDigits(a.personRowNo) },
            { label: "نحوه‌ی ورود", value: a.entryPathName },
          ]}
        />
      </section>
      <section>
        <CardTitle>صندلی</CardTitle>
        <DetailList
          items={[
            { label: "سمت", value: a.jobTitleName },
            { label: "محل در سازمان", value: a.orgUnitPath.join(" / ") },
            { label: "گروه شغلی", value: a.familyName },
            { label: "سطح", value: levelBadge(a) },
            {
              label: "سمت هدف",
              value: a.isTarget
                ? a.centerApproved
                  ? "بله — تأییدشده"
                  : "بله — در انتظار تأیید مرکز"
                : "خیر",
            },
          ]}
        />
      </section>
      <section>
        <CardTitle>دوره</CardTitle>
        <DetailList
          items={[
            { label: "از", value: formatDateFa(a.effectiveFrom) },
            { label: "تا", value: a.effectiveTo ? formatDateFa(a.effectiveTo) : "جاری" },
            { label: "وضعیت", value: <AssignmentStatus a={a} /> },
            { label: "توضیحات", value: a.notes },
          ]}
        />
      </section>
    </div>
  ),
  footer: (a) => (
    <>
      <LinkButton href={`${PEOPLE_HREF}/${a.personId}`} variant="outline" icon={<UserIcon />}>
        پروفایل فرد
      </LinkButton>
      <LinkButton href={`${ASSIGNMENTS_HREF}/${a.id}/edit`} icon={<EditIcon />}>
        ویرایش
      </LinkButton>
    </>
  ),
};

export function AssignmentTable({ rows }: { rows: AssignmentDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="assignments"
      getRowId={(r) => r.id}
      emptyMessage="هنوز انتصابی ثبت نشده است"
    />
  );
}
