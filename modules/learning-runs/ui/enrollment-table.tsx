"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { EditIcon } from "@/components/ui/icons";
import { Badge, DetailList } from "@/components/ui/layout";
import { formatDateFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { ENROLLMENTS_API, RUNS_HREF } from "../kinds";
import type { EnrollmentDto, RunDto } from "../schema";
import { attendanceBadge, enrollmentStatusBadge, hoursText, percentText } from "./run-parts";

type RunInfo = Pick<RunDto, "id" | "criteria" | "sessions" | "spotPlayer" | "status">;

/** Everything about one participant: facts, attendance per session, criterion scores, licence. */
function EnrollmentSummary({ e, run }: { e: EnrollmentDto; run: RunInfo }) {
  return (
    <div className="flex flex-col gap-4">
      <DetailList
        items={[
          { label: "کد ملی", value: e.person.nationalId && toPersianDigits(e.person.nationalId) },
          { label: "موبایل", value: e.person.mobile && toPersianDigits(e.person.mobile) },
          { label: "وضعیت", value: enrollmentStatusBadge(e) },
          { label: "منبع ثبت‌نام", value: e.sourceLabel },
          { label: "درصد حضور", value: percentText(e.attendancePercent) },
          { label: "نمره‌ی دوره", value: percentText(e.achievedPercent) },
          { label: "ساعت کسب‌شده", value: hoursText(e.earnedHours) },
          ...(run.spotPlayer
            ? [
                {
                  label: "لایسنس اسپات‌پلیر",
                  value: e.spotPlayerLicense ? (
                    <span dir="ltr" className="break-all font-mono text-xs">
                      {e.spotPlayerLicense}
                    </span>
                  ) : null,
                },
                {
                  label: "لینک اختصاصی",
                  value: e.spotPlayerUrl ? (
                    <a
                      href={e.spotPlayerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      باز کردن
                    </a>
                  ) : null,
                },
              ]
            : []),
        ]}
      />
      {e.missing.length > 0 && <p className="text-xs text-warning">بدون نمره: {e.missing.join("، ")}</p>}
      {run.criteria.some((c) => c.source === "manual") && (
        <section className="flex flex-col gap-1 text-sm">
          <h3 className="font-semibold">نمره‌ی معیارها (۱ تا ۵)</h3>
          {run.criteria
            .filter((c) => c.source === "manual")
            .map((c) => (
              <div key={c.key} className="flex justify-between gap-2 border-b border-border/60 py-1">
                <span>{c.label}</span>
                <span className="tabular-nums">
                  {e.scores[c.key] ? toPersianDigits(e.scores[c.key]!) : "—"}
                </span>
              </div>
            ))}
        </section>
      )}
      {run.sessions.length > 0 && (
        <section className="flex flex-col gap-1 text-sm">
          <h3 className="font-semibold">حضور و غیاب</h3>
          <div className="flex flex-wrap gap-2">
            {run.sessions.map((s, i) => (
              <span
                key={s.id}
                className="flex items-center gap-1 text-xs"
                title={formatDateFa(s.sessionDate)}
              >
                {toPersianDigits(i + 1)}: {attendanceBadge(e.attendance[s.id])}
              </span>
            ))}
          </div>
        </section>
      )}
      {e.note && <p className="whitespace-pre-line text-sm leading-7">{e.note}</p>}
    </div>
  );
}

export function EnrollmentTable({ run, rows }: { run: RunInfo; rows: EnrollmentDto[] }) {
  const base = `${RUNS_HREF}/${run.id}/enrollments`;
  const finished = run.status === "finished";
  const columns: ColumnDef<EnrollmentDto, unknown>[] = [
    { id: "name", header: "نام", accessorFn: (e) => e.person.fullName, meta: { primary: true } },
    {
      id: "nationalId",
      header: "کد ملی",
      accessorFn: (e) => e.person.nationalId ?? "",
      cell: ({ row }) => (
        <span className="tabular-nums">{toPersianDigits(row.original.person.nationalId ?? "—")}</span>
      ),
    },
    { accessorKey: "sourceLabel", header: "منبع" },
    {
      accessorKey: "status",
      header: "وضعیت",
      cell: ({ row }) => enrollmentStatusBadge(row.original),
      meta: { csv: (e) => e.statusLabel },
    },
    {
      accessorKey: "attendancePercent",
      header: "حضور",
      cell: ({ row }) => percentText(row.original.attendancePercent),
      meta: {
        className: "tabular-nums",
        csv: (e) => (e.attendancePercent === null ? "" : String(e.attendancePercent)),
      },
    },
    {
      accessorKey: "achievedPercent",
      header: "نمره",
      cell: ({ row }) =>
        row.original.missing.length ? (
          <span className="text-xs text-warning" title={row.original.missing.join("، ")}>
            ناقص ({toPersianDigits(row.original.missing.length)})
          </span>
        ) : (
          percentText(row.original.achievedPercent)
        ),
      meta: {
        className: "tabular-nums",
        csv: (e) => (e.achievedPercent === null ? "" : String(e.achievedPercent)),
      },
    },
    {
      accessorKey: "earnedHours",
      header: "ساعت",
      cell: ({ row }) => hoursText(row.original.earnedHours),
      meta: {
        className: "whitespace-nowrap tabular-nums",
        csv: (e) => (e.earnedHours === null ? "" : String(e.earnedHours)),
      },
    },
    ...(run.spotPlayer
      ? [
          {
            id: "license",
            header: "لایسنس",
            accessorFn: (e: EnrollmentDto) => (e.spotPlayerLicense ? 1 : 0),
            cell: ({ row }: { row: { original: EnrollmentDto } }) =>
              row.original.spotPlayerLicense ? (
                <Badge tone="success">ثبت‌شده</Badge>
              ) : (
                <Badge tone="warning">ندارد</Badge>
              ),
            // Licences are personal: never exported.
            meta: { csv: false },
          } satisfies ColumnDef<EnrollmentDto, unknown>,
        ]
      : []),
    {
      id: "actions",
      header: "عملیات",
      enableSorting: false,
      meta: { csv: false },
      cell: ({ row }) => (
        <RowActions
          baseHref={base}
          apiUrl={ENROLLMENTS_API}
          id={row.original.id}
          what={`ثبت‌نام «${row.original.person.fullName}»`}
          canView={false}
          canDelete={!finished}
        />
      ),
    },
  ];
  const details: DataTableDetails<EnrollmentDto> = {
    title: (e) => e.person.fullName,
    description: (e) => e.statusLabel,
    render: (e) => <EnrollmentSummary e={e} run={run} />,
    footer: (e) => (
      <LinkButton href={`${base}/${e.id}/edit`} icon={<EditIcon />}>
        ویرایش
      </LinkButton>
    ),
  };
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="learning-participants"
      getRowId={(e) => e.id}
      emptyMessage="هنوز کسی در این اجرا ثبت‌نام نکرده است"
    />
  );
}
