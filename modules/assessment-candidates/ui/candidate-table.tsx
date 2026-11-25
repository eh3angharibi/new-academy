"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useMemo } from "react";
import { RowActions } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { AssessmentIcon, EditIcon } from "@/components/ui/icons";
import { Badge, DetailList } from "@/components/ui/layout";
import { formatDateFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import {
  AC_HREF,
  CANDIDATES_API,
  candidateStatusOf,
  recommendationOf,
} from "@/modules/assessment-centers/kinds";
import { MODELS_HREF } from "@/modules/competency-models/rules";
import type { CandidateDto } from "../schema";

const statusBadge = (c: CandidateDto) => {
  const s = candidateStatusOf(c.status);
  return <Badge tone={s.tone}>{s.label}</Badge>;
};

const targetText = (c: CandidateDto) =>
  `${c.targetJobTitle.name}${c.targetUnit ? ` — ${c.targetUnit.name}` : ""}`;

const modelCell = (c: CandidateDto) =>
  c.model ? (
    <Link href={`${MODELS_HREF}/${c.model.id}`} className="text-primary hover:underline">
      {c.model.name} (ن{toPersianDigits(c.model.version)})
    </Link>
  ) : (
    <Badge tone="danger">بدون مدل تأییدشده</Badge>
  );

/** «۶۸٫۲ تأیید برای انتصاب» once finalized. */
function resultCell(c: CandidateDto) {
  if (!c.result.finalized) return <span className="text-muted-foreground">—</span>;
  const rec = c.result.recommendation ? recommendationOf(c.result.recommendation) : null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <span className="tabular-nums font-medium">
        {c.result.finalScore === null ? "—" : toPersianDigits(c.result.finalScore)}
      </span>
      {rec && <Badge tone={rec.tone}>{rec.label}</Badge>}
    </span>
  );
}

const assessorsText = (c: CandidateDto) =>
  c.assessors.map((a) => `${a.fullName}${a.hasConflict ? " (تعارض)" : ""}`).join("، ") || "—";

function columnsFor(centerId: string): ColumnDef<CandidateDto, unknown>[] {
  return [
    { id: "person", header: "شرکت‌کننده", accessorFn: (r) => r.person.fullName, meta: { primary: true } },
    { id: "target", header: "سمت هدف", accessorFn: (r) => targetText(r) },
    {
      id: "level",
      header: "گروه و سطح",
      accessorFn: (r) => `${r.targetJobTitle.familyName}، ${r.targetJobTitle.levelLabel}`,
    },
    { id: "nominator", header: "معرفی‌کننده", accessorFn: (r) => r.nominatingUnit?.name ?? "—" },
    {
      id: "assessors",
      header: "ارزیابان",
      accessorFn: (r) => r.assessors.length,
      cell: ({ row }) => {
        const c = row.original;
        const conflicts = c.assessors.filter((a) => a.hasConflict).length;
        return (
          <span className="tabular-nums">
            {toPersianDigits(c.assessors.length - conflicts)}
            {conflicts > 0 && (
              <Badge tone="warning" className="ms-1">
                {toPersianDigits(conflicts)} تعارض
              </Badge>
            )}
          </span>
        );
      },
      meta: { csv: (r) => assessorsText(r) },
    },
    {
      id: "result",
      header: "نتیجه",
      accessorFn: (r) => r.result.finalScore ?? -1,
      cell: ({ row }) => resultCell(row.original),
      meta: {
        csv: (r) =>
          r.result.finalScore === null ? "" : `${r.result.finalScore} ${r.result.recommendationLabel ?? ""}`,
      },
    },
    {
      id: "model",
      header: "مدل شایستگی",
      accessorFn: (r) => r.model?.name ?? "",
      cell: ({ row }) => modelCell(row.original),
    },
    {
      accessorKey: "status",
      header: "وضعیت",
      cell: ({ row }) => statusBadge(row.original),
      meta: { csv: (r) => r.statusLabel },
    },
    {
      id: "actions",
      header: "عملیات",
      enableSorting: false,
      meta: { csv: false },
      cell: ({ row }) => (
        <div className="flex items-center gap-0.5">
          <LinkButton
            href={`${AC_HREF}/${centerId}/candidates/${row.original.id}/integration`}
            variant="ghost"
            size="icon"
            aria-label={`نمره‌ها و یکپارچه‌سازی «${row.original.person.fullName}»`}
            title="نمره‌ها و یکپارچه‌سازی"
          >
            <AssessmentIcon />
          </LinkButton>
          <RowActions
            baseHref={`${AC_HREF}/${centerId}/candidates`}
            apiUrl={CANDIDATES_API}
            id={row.original.id}
            what={`«${row.original.person.fullName}» از این کانون`}
            canView={false}
          />
        </div>
      ),
    },
  ];
}

function detailsFor(centerId: string): DataTableDetails<CandidateDto> {
  return {
    title: (c) => c.person.fullName,
    description: (c) => `${c.center.code} · ${c.statusLabel}`,
    render: (c) => (
      <div className="flex flex-col gap-4">
        <DetailList
          items={[
            { label: "کد ملی", value: c.person.nationalId },
            { label: "موبایل", value: c.person.mobile ? <span dir="ltr">{c.person.mobile}</span> : null },
            { label: "سمت هدف", value: targetText(c) },
            {
              label: "گروه شغلی و سطح",
              value: `${c.targetJobTitle.familyName}، ${c.targetJobTitle.levelLabel}`,
            },
            { label: "معرفی‌کننده", value: c.nominatingUnit?.name },
            {
              label: "نامه‌ی معرفی",
              value:
                c.nominationLetterNo || c.nominationLetterDate
                  ? `${c.nominationLetterNo ?? ""}${c.nominationLetterDate ? ` — ${formatDateFa(c.nominationLetterDate)}` : ""}`
                  : null,
            },
            { label: "مدل شایستگی", value: modelCell(c) },
            { label: "وضعیت", value: statusBadge(c) },
          ]}
        />
        <div className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-muted-foreground">ارزیابان</span>
          {c.assessors.length ? (
            <ul className="flex flex-col gap-1">
              {c.assessors.map((a) => (
                <li key={a.assessorId}>
                  {a.fullName}
                  {a.hasConflict && <span className="text-warning"> — تعارض منافع: {a.conflictNote}</span>}
                </li>
              ))}
            </ul>
          ) : (
            "—"
          )}
        </div>
        {c.note && <p className="whitespace-pre-line text-sm leading-7">{c.note}</p>}
      </div>
    ),
    footer: (c) => (
      <>
        <LinkButton
          href={`${AC_HREF}/${centerId}/candidates/${c.id}/integration`}
          variant="outline"
          icon={<AssessmentIcon />}
        >
          نمره‌ها و یکپارچه‌سازی
        </LinkButton>
        <LinkButton href={`${AC_HREF}/${centerId}/candidates/${c.id}/edit`} icon={<EditIcon />}>
          ویرایش
        </LinkButton>
      </>
    ),
  };
}

export function CandidateTable({ centerId, rows }: { centerId: string; rows: CandidateDto[] }) {
  const columns = useMemo(() => columnsFor(centerId), [centerId]);
  const details = useMemo(() => detailsFor(centerId), [centerId]);
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="assessment-candidates"
      getRowId={(r) => r.id}
      emptyMessage="هنوز شرکت‌کننده‌ای معرفی نشده است"
    />
  );
}
