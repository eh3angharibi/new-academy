"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { RowActions } from "@/components/resource/row-actions";
import { Button, LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { AddIcon, EditIcon, ViewIcon } from "@/components/ui/icons";
import { Badge, DetailList } from "@/components/ui/layout";
import { apiPost } from "@/lib/api-client";
import { formatDateFa, formatNumberFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { notify } from "@/lib/notify";
import { CERTS_HREF } from "@/modules/certificates/kinds";
import {
  CANDIDATES_API,
  NEEDS_API,
  SUCCESSION_HREF,
  candidateStatusOf,
  needStatusOf,
  placementOf,
} from "../kinds";
import type { HolderRow, MatchDto, NeedDto, SuccessionCandidateDto } from "../schema";

const fa = (n: number | null) => formatNumberFa(n);

// ── Needs ──

const needColumns: ColumnDef<NeedDto, unknown>[] = [
  { id: "post", header: "سمت هدف", accessorFn: (r) => r.post.title, meta: { primary: true } },
  { id: "unit", header: "واحد", accessorFn: (r) => r.post.unit },
  { id: "level", header: "گروه / سطح", accessorFn: (r) => `${r.post.family} · ${r.post.levelLabel}` },
  { accessorKey: "reasonLabel", header: "علت" },
  {
    accessorKey: "neededBy",
    header: "زمان نیاز",
    cell: ({ row }) => formatDateFa(row.original.neededBy),
    meta: { csv: (r) => formatDateFa(r.neededBy) },
  },
  {
    id: "status",
    header: "وضعیت",
    accessorFn: (r) => r.statusLabel,
    cell: ({ row }) => (
      <Badge tone={needStatusOf(row.original.status).tone}>{row.original.statusLabel}</Badge>
    ),
  },
  {
    id: "candidates",
    header: "نامزدها",
    accessorFn: (r) => r.counts.candidates,
    cell: ({ row }) => toPersianDigits(row.original.counts.candidates),
    meta: { className: "tabular-nums" },
  },
  {
    id: "actions",
    header: "عملیات",
    enableSorting: false,
    meta: { csv: false },
    cell: ({ row }) => (
      <RowActions
        baseHref={SUCCESSION_HREF}
        apiUrl={NEEDS_API}
        id={row.original.id}
        what={`نیاز «${row.original.post.title}»`}
      />
    ),
  },
];

const needDetails: DataTableDetails<NeedDto> = {
  title: (n) => `${n.post.title} — ${n.post.unit}`,
  description: (n) => `${n.reasonLabel} · ${n.statusLabel}`,
  render: (n) => (
    <DetailList
      items={[
        { label: "گروه / سطح", value: `${n.post.family} · ${n.post.levelLabel}` },
        { label: "متصدی فعلی", value: n.occupants.join("، ") || "خالی" },
        { label: "زمان نیاز", value: n.neededBy ? formatDateFa(n.neededBy) : null },
        { label: "واحد درخواست‌کننده", value: n.requestingUnit?.name },
        {
          label: "نامزدها",
          value: `${toPersianDigits(n.counts.candidates)} نفر · ${toPersianDigits(n.counts.introduced)} معرفی · ${toPersianDigits(n.counts.selected)} انتخاب`,
        },
        { label: "مصوبه", value: n.decision?.label },
        { label: "توضیحات", value: n.note },
      ]}
    />
  ),
  footer: (n) => (
    <LinkButton href={`${SUCCESSION_HREF}/${n.id}`} icon={<ViewIcon />}>
      تطبیق و نامزدها
    </LinkButton>
  ),
};

export function NeedTable({ rows }: { rows: NeedDto[] }) {
  return (
    <DataTable
      columns={needColumns}
      data={rows}
      details={needDetails}
      rowNumbers
      exportName="succession-needs"
      getRowId={(r) => r.id}
      emptyMessage="نیاز مدیریتی ثبت نشده است"
    />
  );
}

// ── System matches ──

function AddButton({ needId, personId, name }: { needId: string; personId: string; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      size="sm"
      variant="outline"
      icon={<AddIcon />}
      loading={busy}
      aria-label={`افزودن ${name} به فهرست بررسی`}
      onClick={async () => {
        setBusy(true);
        try {
          notify.success(
            (await apiPost<{ message: string }>(`${NEEDS_API}/${needId}/candidates`, { personId })).message,
          );
          router.refresh();
        } catch (e) {
          notify.error(e);
        } finally {
          setBusy(false);
        }
      }}
    >
      افزودن
    </Button>
  );
}

const reasonsOf = (m: MatchDto) => [m.fitLabel, ...m.rank.reasons].join("، ");

export function MatchTable({ needId, rows }: { needId: string; rows: MatchDto[] }) {
  const columns: ColumnDef<MatchDto, unknown>[] = [
    { id: "person", header: "فرد واجد شرایط", accessorFn: (r) => r.person.fullName, meta: { primary: true } },
    {
      id: "fit",
      header: "گواهینامه",
      accessorFn: (r) => r.fitLabel,
      cell: ({ row }) => (
        <span className="inline-flex flex-wrap gap-1">
          <Badge tone={row.original.fit === "same" ? "success" : "warning"}>{row.original.fitLabel}</Badge>
          {row.original.certificate.expiringSoon && <Badge tone="warning">رو به انقضا</Badge>}
        </span>
      ),
    },
    { id: "seat", header: "سمت فعلی", accessorFn: (r) => r.currentSeat ?? "—" },
    {
      id: "total",
      header: "امتیاز",
      accessorFn: (r) => r.rank.total,
      cell: ({ row }) => fa(row.original.rank.total),
      meta: { className: "tabular-nums" },
    },
    {
      id: "add",
      header: "",
      enableSorting: false,
      meta: { csv: false },
      cell: ({ row }) => (
        <AddButton needId={needId} personId={row.original.person.id} name={row.original.person.fullName} />
      ),
    },
  ];
  const details: DataTableDetails<MatchDto> = {
    title: (m) => m.person.fullName,
    description: (m) => reasonsOf(m),
    render: (m) => (
      <DetailList
        items={[
          {
            label: "گواهینامه",
            value: (
              <Link className="text-primary hover:underline" href={`${CERTS_HREF}/${m.certificate.id}`}>
                {m.certificate.number} ({m.certificate.levelLabel}) — تا{" "}
                {formatDateFa(m.certificate.expiresAt)}
              </Link>
            ),
          },
          { label: "سمت فعلی", value: `${m.currentSeat ?? "ندارد"}${m.inTargetSeat ? " (سمت هدف)" : ""}` },
          { label: "تناسب شغل", value: fa(m.rank.fit) },
          { label: "آمادگی ارزیابی", value: fa(m.rank.assessment) },
          { label: "مسیر شغلی", value: fa(m.rank.career) },
          { label: "توسعه", value: fa(m.rank.development) },
          { label: "امتیاز کل", value: fa(m.rank.total) },
        ]}
      />
    ),
    footer: (m) => <AddButton needId={needId} personId={m.person.id} name={m.person.fullName} />,
  };
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="succession-matches"
      getRowId={(r) => r.person.id}
      emptyMessage="دارنده‌ی گواهینامه‌ی معتبرِ هم‌گروه و هم‌سطح (یا یک سطح پایین‌تر) پیدا نشد"
    />
  );
}

// ── Shortlist ──

export function CandidateTable({ rows }: { rows: SuccessionCandidateDto[] }) {
  const columns: ColumnDef<SuccessionCandidateDto, unknown>[] = [
    { id: "person", header: "نامزد", accessorFn: (r) => r.person.fullName, meta: { primary: true } },
    {
      id: "source",
      header: "منشأ",
      accessorFn: (r) => (r.source === "system" ? "پیشنهاد سامانه" : "افزوده‌ی دستی"),
    },
    {
      accessorKey: "rankScore",
      header: "امتیاز",
      cell: ({ row }) => fa(row.original.rankScore),
      meta: { className: "tabular-nums" },
    },
    {
      id: "status",
      header: "وضعیت",
      accessorFn: (r) => r.statusLabel,
      cell: ({ row }) => (
        <Badge tone={candidateStatusOf(row.original.status).tone}>{row.original.statusLabel}</Badge>
      ),
    },
    {
      id: "actions",
      header: "عملیات",
      enableSorting: false,
      meta: { csv: false },
      cell: ({ row }) => (
        <RowActions
          baseHref={`${SUCCESSION_HREF}/${row.original.needId}/candidates`}
          apiUrl={CANDIDATES_API}
          id={row.original.id}
          what={`${row.original.person.fullName} از فهرست بررسی`}
          canView={false}
        />
      ),
    },
  ];
  const details: DataTableDetails<SuccessionCandidateDto> = {
    title: (c) => c.person.fullName,
    description: (c) => c.statusLabel,
    render: (c) => (
      <DetailList
        items={[
          {
            label: "گواهینامه",
            value: c.certificate ? `${c.certificate.number} (${c.certificate.levelLabel})` : "ندارد",
          },
          { label: "امتیاز (هنگام افزودن)", value: fa(c.rankScore) },
          { label: "دلیل رتبه", value: c.rankReasons },
          { label: "تاریخ معرفی", value: c.introducedAt ? formatDateFa(c.introducedAt) : null },
          { label: "تاریخ تصمیم", value: c.decidedAt ? formatDateFa(c.decidedAt) : null },
          { label: "انتصاب", value: c.assignment?.label },
          { label: "توضیحات", value: c.note },
        ]}
      />
    ),
    footer: (c) => (
      <LinkButton href={`${SUCCESSION_HREF}/${c.needId}/candidates/${c.id}/edit`} icon={<EditIcon />}>
        وضعیت و تصمیم
      </LinkButton>
    ),
  };
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="succession-shortlist"
      getRowId={(r) => r.id}
      emptyMessage="هنوز کسی به فهرست بررسی اضافه نشده است"
    />
  );
}

// ── Council report ──

const holderColumns: ColumnDef<HolderRow, unknown>[] = [
  { id: "person", header: "دارنده", accessorFn: (r) => r.person.fullName, meta: { primary: true } },
  { accessorKey: "family", header: "گروه شغلی" },
  { accessorKey: "levelLabel", header: "سطح" },
  { accessorKey: "seat", header: "سمت فعلی", cell: ({ row }) => row.original.seat ?? "—" },
  {
    id: "placement",
    header: "وضعیت انتصاب",
    accessorFn: (r) => r.placementLabel,
    cell: ({ row }) => (
      <Badge tone={placementOf(row.original.placement).tone}>{row.original.placementLabel}</Badge>
    ),
  },
  {
    accessorKey: "openShortlists",
    header: "در فهرست بررسی",
    cell: ({ row }) => toPersianDigits(row.original.openShortlists),
    meta: { className: "tabular-nums" },
  },
];

const holderDetails: DataTableDetails<HolderRow> = {
  title: (h) => h.person.fullName,
  description: (h) => `${h.family} · ${h.levelLabel}`,
  render: (h) => (
    <DetailList
      items={[
        { label: "گواهینامه", value: <span dir="ltr">{h.number}</span> },
        { label: "اعتبار تا", value: formatDateFa(h.expiresAt) },
        { label: "سمت فعلی", value: h.seat ?? "ندارد" },
        { label: "وضعیت انتصاب", value: h.placementLabel },
        { label: "نیازهای باز که در فهرستشان است", value: toPersianDigits(h.openShortlists) },
      ]}
    />
  ),
  footer: (h) => (
    <LinkButton href={`${CERTS_HREF}/${h.certificateId}`} icon={<ViewIcon />}>
      پرونده‌ی گواهینامه
    </LinkButton>
  ),
};

export function HolderTable({ rows }: { rows: HolderRow[] }) {
  return (
    <DataTable
      columns={holderColumns}
      data={rows}
      details={holderDetails}
      rowNumbers
      exportName="certificate-holders-placement"
      getRowId={(r) => r.certificateId}
      emptyMessage="گواهینامه‌ی معتبری وجود ندارد"
    />
  );
}
