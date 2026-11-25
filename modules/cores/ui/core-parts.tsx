"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { RowActions } from "@/components/resource/row-actions";
import { LinkButton } from "@/components/ui/button";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { EditIcon, UsersIcon } from "@/components/ui/icons";
import { Badge, DetailList } from "@/components/ui/layout";
import { formatDateFa, formatNumberFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { CERTS_HREF } from "@/modules/certificates/kinds";
import {
  CORES_HREF,
  PROGRAMS_API,
  PROPOSALS_API,
  attendeeStatusOf,
  membershipStatusOf,
  programStatusOf,
  proposalStatusOf,
} from "../kinds";
import type { MembershipDto, ProgramDto, ProposalDto } from "../schema";

const num = (n: number) => toPersianDigits(n);

// ── Members ──

const certCell = (m: MembershipDto) =>
  m.certificate ? (
    <span className="inline-flex flex-wrap items-center gap-1">
      <Link className="text-primary hover:underline" href={`${CERTS_HREF}/${m.certificate.id}`} dir="ltr">
        {m.certificate.number}
      </Link>
      <span className="text-xs text-muted-foreground">({m.certificate.levelLabel})</span>
      {m.certificate.expired && <Badge tone="warning">منقضی</Badge>}
    </span>
  ) : (
    "—"
  );

export function MemberTable({ coreId, rows }: { coreId: string; rows: MembershipDto[] }) {
  const columns: ColumnDef<MembershipDto, unknown>[] = [
    { id: "person", header: "عضو", accessorFn: (r) => r.person.fullName, meta: { primary: true } },
    {
      id: "cert",
      header: "گواهینامه",
      accessorFn: (r) => r.certificate?.number ?? "",
      cell: ({ row }) => certCell(row.original),
    },
    {
      accessorKey: "status",
      header: "وضعیت",
      accessorFn: (r) => r.statusLabel,
      cell: ({ row }) => (
        <Badge tone={membershipStatusOf(row.original.status).tone}>{row.original.statusLabel}</Badge>
      ),
    },
    {
      accessorKey: "joinedAt",
      header: "عضویت از",
      cell: ({ row }) => formatDateFa(row.original.joinedAt),
      meta: { csv: (r) => formatDateFa(r.joinedAt) },
    },
    {
      accessorKey: "attended",
      header: "حضور در برنامه‌ها",
      cell: ({ row }) => num(row.original.attended),
      meta: { className: "tabular-nums" },
    },
    {
      accessorKey: "approvedProposals",
      header: "پیشنهاد تأییدشده",
      cell: ({ row }) => num(row.original.approvedProposals),
      meta: { className: "tabular-nums" },
    },
  ];
  const details: DataTableDetails<MembershipDto> = {
    title: (m) => m.person.fullName,
    description: (m) => m.statusLabel,
    render: (m) => (
      <DetailList
        items={[
          { label: "گواهینامه", value: certCell(m) },
          { label: "عضویت از", value: formatDateFa(m.joinedAt) },
          { label: "پایان", value: m.endedAt ? `${formatDateFa(m.endedAt)} — ${m.endReason ?? ""}` : null },
          { label: "حضور در برنامه‌های برگزارشده", value: num(m.attended) },
          { label: "پیشنهادهای تأییدشده", value: num(m.approvedProposals) },
          { label: "توضیحات", value: m.note },
        ]}
      />
    ),
    footer: (m) =>
      m.status !== "ended" && (
        <LinkButton href={`${CORES_HREF}/${coreId}/members/${m.id}`} icon={<EditIcon />}>
          تعلیق / فعال‌سازی
        </LinkButton>
      ),
  };
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="core-members"
      getRowId={(r) => r.id}
      emptyMessage="هنوز عضوی نیست؛ اعضا با صدور گواهینامه‌ی گروه خودکار اضافه می‌شوند"
    />
  );
}

// ── Programs ──

export function ProgramTable({ coreId, rows }: { coreId: string; rows: ProgramDto[] }) {
  const base = `${CORES_HREF}/${coreId}/programs`;
  const columns: ColumnDef<ProgramDto, unknown>[] = [
    { accessorKey: "title", header: "برنامه", meta: { primary: true } },
    { accessorKey: "kindLabel", header: "نوع" },
    {
      accessorKey: "heldOn",
      header: "تاریخ",
      cell: ({ row }) => formatDateFa(row.original.heldOn),
      meta: { csv: (r) => formatDateFa(r.heldOn) },
    },
    {
      id: "status",
      header: "وضعیت",
      accessorFn: (r) => r.statusLabel,
      cell: ({ row }) => (
        <Badge tone={programStatusOf(row.original.status).tone}>{row.original.statusLabel}</Badge>
      ),
    },
    {
      id: "attendance",
      header: "حاضر / دعوت",
      accessorFn: (r) => r.counts.present,
      cell: ({ row }) => `${num(row.original.counts.present)} / ${num(row.original.counts.invited)}`,
      meta: { className: "tabular-nums" },
    },
    {
      id: "actions",
      header: "عملیات",
      enableSorting: false,
      meta: { csv: false },
      cell: ({ row }) => (
        <RowActions
          baseHref={base}
          apiUrl={PROGRAMS_API}
          id={row.original.id}
          what={`برنامه‌ی «${row.original.title}»`}
          canView={false}
        />
      ),
    },
  ];
  const details: DataTableDetails<ProgramDto> = {
    title: (p) => p.title,
    description: (p) => `${p.kindLabel} · ${formatDateFa(p.heldOn)} · ${p.statusLabel}`,
    render: (p) => (
      <div className="flex flex-col gap-4">
        <DetailList
          items={[
            { label: "مدت", value: p.hours === null ? null : `${formatNumberFa(p.hours)} ساعت` },
            { label: "محل", value: p.venue },
            { label: "پیشنهادهای ثبت‌شده", value: num(p.proposals) },
          ]}
        />
        {p.description && <p className="whitespace-pre-line text-sm leading-7">{p.description}</p>}
        {p.outcomes && (
          <div>
            <h3 className="mb-1 text-sm font-semibold">موضوعات، تجربه‌ها و دستاوردها</h3>
            <p className="whitespace-pre-line text-sm leading-7">{p.outcomes}</p>
          </div>
        )}
        {p.attendees.length > 0 && (
          <ul className="flex flex-wrap gap-1.5 text-xs">
            {p.attendees.map((a) => (
              <li key={a.personId}>
                <Badge tone={attendeeStatusOf(a.status).tone}>
                  {a.fullName} — {attendeeStatusOf(a.status).label}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
    ),
    footer: (p) => (
      <>
        <LinkButton href={`${base}/${p.id}/attendance`} variant="outline" icon={<UsersIcon />}>
          دعوت و حضور
        </LinkButton>
        <LinkButton href={`${base}/${p.id}/edit`} icon={<EditIcon />}>
          ویرایش
        </LinkButton>
      </>
    ),
  };
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      exportName="core-programs"
      getRowId={(r) => r.id}
      emptyMessage="هنوز برنامه‌ای تعریف نشده است"
    />
  );
}

// ── Proposals ──

export function ProposalTable({ coreId, rows }: { coreId: string; rows: ProposalDto[] }) {
  const base = `${CORES_HREF}/${coreId}/proposals`;
  const columns: ColumnDef<ProposalDto, unknown>[] = [
    { accessorKey: "title", header: "عنوان", meta: { primary: true } },
    { accessorKey: "kindLabel", header: "نوع" },
    {
      id: "authors",
      header: "پیشنهاددهندگان",
      accessorFn: (r) => r.authors.map((a) => a.fullName).join("، "),
    },
    {
      accessorKey: "raisedOn",
      header: "تاریخ",
      cell: ({ row }) => formatDateFa(row.original.raisedOn),
      meta: { csv: (r) => formatDateFa(r.raisedOn) },
    },
    {
      id: "status",
      header: "وضعیت",
      accessorFn: (r) => r.statusLabel,
      cell: ({ row }) => (
        <Badge tone={proposalStatusOf(row.original.status).tone}>{row.original.statusLabel}</Badge>
      ),
    },
    {
      id: "actions",
      header: "عملیات",
      enableSorting: false,
      meta: { csv: false },
      cell: ({ row }) => (
        <RowActions
          baseHref={base}
          apiUrl={PROPOSALS_API}
          id={row.original.id}
          what={`«${row.original.title}»`}
          canView={false}
        />
      ),
    },
  ];
  const details: DataTableDetails<ProposalDto> = {
    title: (p) => p.title,
    description: (p) => `${p.kindLabel} · ${p.statusLabel}`,
    render: (p) => (
      <div className="flex flex-col gap-4">
        <DetailList
          items={[
            { label: "پیشنهاددهندگان", value: p.authors.map((a) => a.fullName).join("، ") || null },
            { label: "برنامه", value: p.program?.title },
            { label: "تاریخ طرح", value: formatDateFa(p.raisedOn) },
            { label: "مصوبه", value: p.decision?.label },
            { label: "توضیحات", value: p.note },
          ]}
        />
        {p.description && <p className="whitespace-pre-line text-sm leading-7">{p.description}</p>}
      </div>
    ),
    footer: (p) => (
      <LinkButton href={`${base}/${p.id}/edit`} icon={<EditIcon />}>
        ویرایش
      </LinkButton>
    ),
  };
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      exportName="core-proposals"
      getRowId={(r) => r.id}
      emptyMessage="هنوز پیشنهاد یا موضوعی ثبت نشده است"
    />
  );
}
