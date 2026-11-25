"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { RowActions } from "@/components/resource/row-actions";
import { Button, LinkButton } from "@/components/ui/button";
import { confirmDialog } from "@/components/ui/confirm-dialog";
import { DataTable, type DataTableDetails } from "@/components/ui/data-table";
import { AddIcon, LearningIcon } from "@/components/ui/icons";
import { Badge, DetailList } from "@/components/ui/layout";
import { apiPost } from "@/lib/api-client";
import { formatDateFa, formatNumberFa } from "@/lib/date-fa";
import { notify } from "@/lib/notify";
import { RUNS_HREF } from "@/modules/learning-runs/kinds";
import { PLAN_ITEMS_API, PLANS_API, PLANS_HREF, priorityOf } from "../kinds";
import type { PlanItemDto } from "../schema";

const fa = (n: number | null) => formatNumberFa(n);
const rial = (n: number | null) => (n === null ? "—" : `${formatNumberFa(n)} ریال`);

/** «۲ از ۳» with a tone by completion. */
function Ratio({ actual, planned }: { actual: number; planned: number }) {
  const tone = !planned ? "neutral" : actual >= planned ? "success" : actual > 0 ? "warning" : "danger";
  return (
    <Badge tone={tone}>
      {fa(actual)} از {fa(planned)}
    </Badge>
  );
}

/** «افزودن ردیف از مسیرهای یادگیری». */
export function GenerateButton({ planId }: { planId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="outline"
      size="sm"
      icon={<LearningIcon />}
      loading={busy}
      onClick={async () => {
        const okay = await confirmDialog({
          title: "ردیف از مسیرهای یادگیری",
          message:
            "برای هر دوره‌ی الزامی مسیرهای یادگیری، تعداد افراد مشمولی که آن را نگذرانده‌اند محاسبه و به‌عنوان ردیف «طول سال» اضافه می‌شود. دوره‌هایی که در برنامه هستند تغییر نمی‌کنند.",
          confirmText: "افزودن",
        });
        if (!okay) return;
        setBusy(true);
        try {
          const res = await apiPost<{ message: string }>(`${PLANS_API}/${planId}/generate`);
          notify.success(res.message);
          router.refresh();
        } catch (e) {
          notify.error(e);
        } finally {
          setBusy(false);
        }
      }}
    >
      ردیف از مسیرهای یادگیری
    </Button>
  );
}

/** Planned courses with plan vs actual; the popup lists the row's runs. */
export function PlanItemTable({
  planId,
  rows,
  open,
}: {
  planId: string;
  rows: PlanItemDto[];
  open: boolean;
}) {
  const base = `${PLANS_HREF}/${planId}/items`;
  const columns: ColumnDef<PlanItemDto, unknown>[] = [
    { id: "course", header: "دوره", accessorFn: (r) => r.course.title, meta: { primary: true } },
    { accessorKey: "quarterLabel", header: "فصل" },
    {
      accessorKey: "priority",
      header: "اولویت",
      cell: ({ row }) => (
        <Badge tone={priorityOf(row.original.priority).tone}>{row.original.priorityLabel}</Badge>
      ),
      meta: { csv: (r) => r.priorityLabel },
    },
    { accessorKey: "originLabel", header: "منشأ" },
    {
      id: "runs",
      header: "اجرا",
      accessorFn: (r) => r.actual.runs,
      cell: ({ row }) => <Ratio actual={row.original.actual.runs} planned={row.original.plannedRuns} />,
      meta: { csv: (r) => `${r.actual.runs}/${r.plannedRuns}` },
    },
    {
      id: "people",
      header: "نفر",
      accessorFn: (r) => r.actual.participants,
      cell: ({ row }) => (
        <Ratio actual={row.original.actual.participants} planned={row.original.plannedParticipants} />
      ),
      meta: { csv: (r) => `${r.actual.participants}/${r.plannedParticipants}` },
    },
    {
      id: "hours",
      header: "نفر-ساعت",
      accessorFn: (r) => r.actual.hours,
      cell: ({ row }) => fa(row.original.actual.hours),
      meta: { className: "tabular-nums" },
    },
    {
      id: "budget",
      header: "بودجه / هزینه",
      accessorFn: (r) => r.plannedBudget ?? 0,
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-xs tabular-nums">
          {fa(row.original.plannedBudget)} / {fa(row.original.actual.cost)}
        </span>
      ),
      meta: { csv: (r) => `${r.plannedBudget ?? ""}/${r.actual.cost}` },
    },
    {
      id: "actions",
      header: "عملیات",
      enableSorting: false,
      meta: { csv: false },
      cell: ({ row }) => (
        <RowActions
          baseHref={base}
          apiUrl={PLAN_ITEMS_API}
          id={row.original.id}
          what={`ردیف «${row.original.course.title}»`}
          canView={false}
          canEdit={open}
          canDelete={open}
        />
      ),
    },
  ];
  const details: DataTableDetails<PlanItemDto> = {
    title: (r) => r.course.title,
    description: (r) => `${r.quarterLabel} · ${r.originLabel} · اولویت ${r.priorityLabel}`,
    render: (r) => (
      <div className="flex flex-col gap-4">
        <DetailList
          items={[
            {
              label: "اجرای برنامه‌ریزی‌شده / انجام‌شده",
              value: `${fa(r.plannedRuns)} / ${fa(r.actual.runs)}`,
            },
            { label: "اجرای پایان‌یافته", value: fa(r.actual.finishedRuns) },
            {
              label: "نفر برنامه / ثبت‌نام",
              value: `${fa(r.plannedParticipants)} / ${fa(r.actual.participants)}`,
            },
            { label: "قبول‌شده", value: fa(r.actual.passed) },
            { label: "نفر-ساعت تحقق‌یافته", value: fa(r.actual.hours) },
            { label: "بودجه", value: rial(r.plannedBudget) },
            { label: "هزینه‌ی واقعی", value: rial(r.actual.cost) },
          ]}
        />
        {r.note && <p className="whitespace-pre-line text-sm leading-7">{r.note}</p>}
        <section className="flex flex-col gap-2 text-sm">
          <h3 className="font-semibold">اجراهای این ردیف</h3>
          {r.runs.length ? (
            <ul className="flex flex-col gap-1">
              {r.runs.map((x) => (
                <li key={x.id} className="flex flex-wrap gap-2">
                  <Link href={`${RUNS_HREF}/${x.id}`} className="text-primary hover:underline">
                    {x.title}
                  </Link>
                  <span className="text-muted-foreground">
                    {x.statusLabel}
                    {x.startDate ? ` · ${formatDateFa(x.startDate)}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">هنوز اجرایی به این ردیف وصل نشده است.</p>
          )}
        </section>
      </div>
    ),
    footer: (r) =>
      open ? (
        <LinkButton href={`${RUNS_HREF}/new?course=${r.course.id}&planItem=${r.id}`} icon={<AddIcon />}>
          ساخت اجرا برای این ردیف
        </LinkButton>
      ) : null,
  };
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={details}
      rowNumbers
      exportName="learning-plan-items"
      getRowId={(r) => r.id}
      emptyMessage="هنوز ردیفی در برنامه نیست؛ دوره اضافه کنید یا از مسیرهای یادگیری بسازید"
    />
  );
}
