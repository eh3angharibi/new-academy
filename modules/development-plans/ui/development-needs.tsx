"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { AddIcon, CheckIcon, CloseIcon, CourseIcon, EditIcon, WarningIcon } from "@/components/ui/icons";
import { Badge, DetailList } from "@/components/ui/layout";
import { formatDateFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { COURSES_HREF } from "@/modules/learning-courses/kinds";
import { RUNS_HREF } from "@/modules/learning-runs/kinds";
import type { DevelopmentNeedsDto, NeedRow, PlanItemDto } from "../schema";
import { PlanActionDialog, type DialogMode } from "./plan-action-dialog";

const fa = (n: number | null | undefined) => (n == null ? "—" : toPersianDigits(n));
const courseLink = (id: string, title: string) => (
  <Link href={`${COURSES_HREF}/${id}/edit`} className="text-primary hover:underline">
    {title}
  </Link>
);

function needStatus(r: NeedRow) {
  if (r.item) return <Badge tone={r.item.statusTone}>{`برنامه‌ی توسعه: ${r.item.statusLabel}`}</Badge>;
  if (r.status === "no_course") return <Badge tone="danger">دوره‌ی متناسب موجود نیست</Badge>;
  if (r.status === "taken") return <Badge tone="neutral">دوره‌ی متناسب گذرانده / در جریان</Badge>;
  return <Badge tone="info">پیشنهاد سامانه</Badge>;
}

/** Why fitting courses were left out — guidance to complete the catalogue (D-915). */
function skippedText(r: NeedRow) {
  const s = r.skipped;
  const parts = [
    s.belowGap && `گپ فرد از «حداقل گپ» ${fa(s.belowGap)} دوره بیشتر نیست`,
    s.audience && `${fa(s.audience)} دوره مخاطبش گروه/سطح فرد نیست`,
    s.noTarget && `${fa(s.noTarget)} دوره «تا نمره» برای این شایستگی ندارد`,
    s.notHigher && `${fa(s.notHigher)} دوره به سطحی بالاتر از سطح فعلی نمی‌رسد`,
    s.laterStep && `${fa(s.laterStep)} دوره پله‌ی بعدی نیست`,
  ].filter(Boolean);
  return parts.length ? parts.join("؛ ") : "هیچ دوره‌ی فعالی این شایستگی را هدف نگرفته است";
}

type Dialog = { mode: DialogMode; subject: string; itemId?: string; body?: Record<string, string>; courseId?: string };

/** «گپ‌های نیازمند توسعه» + «برنامه‌ی توسعه‌ی فردی» on a person's profile (step 8c). */
export function DevelopmentNeeds({ personId, data }: { personId: string; data: DevelopmentNeedsDto }) {
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const { withScores, canManage } = data;

  const needColumns = useMemo<ColumnDef<NeedRow, unknown>[]>(
    () => [
      { accessorKey: "competency", header: "شایستگی", meta: { primary: true } },
      ...(withScores
        ? [
            {
              accessorKey: "gap",
              header: "گپ",
              cell: ({ row }) => fa(row.original.gap),
              meta: { className: "tabular-nums" },
            } satisfies ColumnDef<NeedRow, unknown>,
          ]
        : []),
      {
        id: "course",
        header: "دوره‌ی پیشنهادی",
        accessorFn: (r) => r.course?.title ?? "",
        cell: ({ row }) =>
          row.original.course ? courseLink(row.original.course.id, row.original.course.title) : "—",
      },
      { accessorKey: "reason", header: "دلیل پیشنهاد" },
      {
        id: "status",
        header: "وضعیت",
        cell: ({ row }) => needStatus(row.original),
        meta: { csv: (r) => r.item?.statusLabel ?? r.status },
      },
      ...(canManage
        ? [
            {
              id: "actions",
              header: "",
              enableSorting: false,
              meta: { csv: false },
              cell: ({ row }) => {
                const r = row.original;
                if (!r.course || r.item || !data.basis) return null;
                return (
                  <Button
                    size="sm"
                    variant="outline"
                    icon={<AddIcon />}
                    onClick={() =>
                      setDialog({
                        mode: "create",
                        subject: `${r.course!.title} — ${r.competency}`,
                        body: {
                          personId,
                          candidateId: data.basis!.candidateId,
                          competencyId: r.competencyId,
                          courseId: r.course!.id,
                        },
                      })
                    }
                  >
                    ثبت در برنامه‌ی توسعه
                  </Button>
                );
              },
            } satisfies ColumnDef<NeedRow, unknown>,
          ]
        : []),
    ],
    [withScores, canManage, data.basis, personId],
  );

  const open = (mode: DialogMode, i: PlanItemDto) =>
    setDialog({ mode, itemId: i.id, courseId: i.courseId ?? undefined, subject: `${i.course ?? i.actionLabel} — ${i.competency}` });

  function itemActions(i: PlanItemDto) {
    if (!canManage) return null;
    const decidable = i.status === "proposed" || i.status === "approved";
    return (
      <div className="flex flex-wrap gap-1.5">
        {i.status === "proposed" && (
          <Button size="sm" icon={<CheckIcon />} onClick={() => open("approve", i)}>
            تأیید پیشنهاد
          </Button>
        )}
        {i.status === "approved" && i.actionType === "course" && (
          <Button size="sm" icon={<CourseIcon />} onClick={() => open("enroll", i)}>
            ثبت‌نام در اجرای دوره
          </Button>
        )}
        {i.status === "approved" && i.actionType !== "course" && (
          <Button size="sm" icon={<CheckIcon />} onClick={() => open("complete", i)}>
            انجام‌شده
          </Button>
        )}
        {decidable && (
          <Button size="sm" variant="outline" icon={<EditIcon />} onClick={() => open("convert", i)}>
            تبدیل به اقدام دیگر
          </Button>
        )}
        {decidable && (
          <Button size="sm" variant="outline" icon={<CloseIcon />} onClick={() => open(i.status === "proposed" ? "reject" : "cancel", i)}>
            {i.status === "proposed" ? "رد" : "لغو"}
          </Button>
        )}
      </div>
    );
  }

  const itemColumns = useMemo<ColumnDef<PlanItemDto, unknown>[]>(
    () => [
      { accessorKey: "competency", header: "شایستگی", meta: { primary: true } },
      {
        id: "course",
        header: "دوره‌ی پیشنهادی",
        accessorFn: (i) => i.course ?? "",
        cell: ({ row }) =>
          row.original.courseId ? courseLink(row.original.courseId, row.original.course!) : "—",
      },
      { accessorKey: "actionLabel", header: "نوع اقدام" },
      { accessorKey: "reason", header: "دلیل پیشنهاد" },
      {
        accessorKey: "createdAt",
        header: "تاریخ پیشنهاد",
        cell: ({ row }) => formatDateFa(row.original.createdAt),
        meta: { className: "tabular-nums" },
      },
      {
        accessorKey: "statusLabel",
        header: "وضعیت",
        cell: ({ row }) => <Badge tone={row.original.statusTone}>{row.original.statusLabel}</Badge>,
      },
      {
        id: "enrollment",
        header: "ثبت‌نام",
        accessorFn: (i) => i.enrollment?.run ?? "",
        cell: ({ row }) => {
          const e = row.original.enrollment;
          return e ? (
            <Link href={`${RUNS_HREF}/${e.runId}`} className="text-primary hover:underline">
              {`${e.run} (${e.statusLabel})`}
            </Link>
          ) : (
            "—"
          );
        },
      },
      ...(canManage
        ? [
            {
              id: "actions",
              header: "",
              enableSorting: false,
              meta: { csv: false },
              cell: ({ row }) => itemActions(row.original),
            } satisfies ColumnDef<PlanItemDto, unknown>,
          ]
        : []),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- itemActions only reads canManage
    [canManage],
  );

  return (
    <div className="flex flex-col gap-6">
      {data.basis ? (
        <p className="text-sm text-muted-foreground">
          مبنا: آخرین نتیجه‌ی نهایی‌شده — کانون «{data.basis.center}» برای سمت «{data.basis.target}»، نهایی‌شده در{" "}
          {formatDateFa(data.basis.finalizedAt)}. هر دوره فقط وقتی پیشنهاد می‌شود که گپ از «حداقل گپ برای پیشنهاد»ِ
          تعریف همان دوره بیشتر باشد.
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          این فرد هنوز نتیجه‌ی کانون نهایی‌شده ندارد؛ پیشنهاد دوره از روی گپ بعد از نهایی‌سازی نتیجه ساخته می‌شود.
        </p>
      )}
      {data.basis && (
        <DataTable
          columns={needColumns}
          data={data.rows}
          getRowId={(r) => r.key}
          exportName="development-needs"
          emptyMessage="گپی بیشتر از «حداقل گپ» دوره‌های کاتالوگ در شایستگی‌های نمره‌دار نیست."
          details={{
            title: (r) => r.competency,
            description: (r) => r.course?.title ?? "بدون دوره‌ی پیشنهادی",
            render: (r) => (
              <div className="flex flex-col gap-3">
                <DetailList
                  items={[
                    ...(withScores
                      ? [
                          { label: "گپ", value: fa(r.gap) },
                          { label: "سطح فعلی", value: r.currentLevel },
                          { label: "سطح هدف دوره", value: r.course?.targetLevel ?? null },
                          {
                            label: "حداقل گپ دوره",
                            value: r.course ? `بیشتر از ${fa(r.course.minGap)}` : null,
                          },
                        ]
                      : []),
                    { label: "دلیل", value: r.reason },
                    { label: "وضعیت", value: needStatus(r) },
                  ]}
                />
                {r.taken.length > 0 && (
                  <p className="text-sm">دوره‌های متناسبی که فرد گذرانده یا در آن ثبت‌نام دارد: {r.taken.join("، ")}</p>
                )}
                {r.status !== "suggested" && (
                  <p className="flex items-start gap-2 text-sm text-warning">
                    <WarningIcon className="mt-0.5 size-4 shrink-0" />
                    {skippedText(r)}
                  </p>
                )}
              </div>
            ),
          }}
        />
      )}
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold">برنامه‌ی توسعه‌ی فردی (IDP)</h3>
        <DataTable
          columns={itemColumns}
          data={data.items}
          getRowId={(i) => i.id}
          exportName="development-plan"
          emptyMessage="هنوز پیشنهادی در برنامه‌ی توسعه‌ی این فرد ثبت نشده است."
          details={{
            title: (i) => i.competency,
            description: (i) => `${i.course ?? i.actionLabel} — ${i.statusLabel}`,
            render: (i) => (
              <DetailList
                items={[
                  { label: "ارزیابی مبنا", value: `${i.center}${i.currentBasis ? "" : " (نتیجه‌ی قبلی)"}` },
                  ...(i.basis
                    ? [
                        { label: "گپ هنگام پیشنهاد", value: fa(i.basis.gap) },
                        { label: "مورد انتظار / توافقی", value: `${fa(i.basis.expectedScore)} / ${fa(i.basis.consensusScore)}` },
                        { label: "«تا نمره»‌ی دوره و وزن", value: `${fa(i.basis.targetScore)} · وزن ${fa(i.basis.weight)}` },
                        { label: "حداقل گپ دوره هنگام پیشنهاد", value: `بیشتر از ${fa(i.basis.minGap)}` },
                      ]
                    : []),
                  { label: "نوع اقدام", value: i.actionLabel },
                  { label: "وضعیت", value: <Badge tone={i.statusTone}>{i.statusLabel}</Badge> },
                  { label: "تاریخ پیشنهاد", value: `${formatDateFa(i.createdAt)}${i.createdBy ? ` — ${i.createdBy}` : ""}` },
                  { label: "تصمیم", value: i.decidedAt && `${formatDateFa(i.decidedAt)}${i.decidedBy ? ` — ${i.decidedBy}` : ""}` },
                  { label: "انجام", value: i.doneAt && formatDateFa(i.doneAt) },
                  { label: "ثبت‌نام", value: i.enrollment && `${i.enrollment.run} (${i.enrollment.statusLabel})` },
                  { label: "یادداشت", value: i.note },
                  { label: "یادداشت تصمیم", value: i.decisionNote },
                ]}
              />
            ),
            footer: (i) => itemActions(i),
          }}
        />
      </section>
      <PlanActionDialog
        mode={dialog?.mode ?? null}
        itemId={dialog?.itemId}
        body={dialog?.body}
        runs={dialog?.courseId ? (data.runs[dialog.courseId] ?? []) : []}
        subject={dialog?.subject ?? ""}
        onClose={() => setDialog(null)}
      />
    </div>
  );
}
