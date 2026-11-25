"use client";

import { useWatch } from "react-hook-form";
import { DateField, NumberField, SelectField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { RowListField } from "@/components/form/row-list";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import {
  DEFAULT_TARGET_HOURS,
  DEFAULT_TARGET_PARTICIPATION,
  ORIGINS,
  PLAN_ITEMS_API,
  PLAN_STATUSES,
  PLANS_API,
  PLANS_HREF,
  PRIORITIES,
  QUARTER_OPTIONS,
} from "../kinds";
import { planItemSchema, planSchema, type PlanDto, type PlanInput, type PlanItemDto } from "../schema";

const opts = (list: readonly { value: string; label: string }[]) =>
  list.map((o) => ({ value: o.value, label: o.label }));

function Approval() {
  const status = useWatch<PlanInput, "status">({ name: "status" });
  if (!status || status === "draft") return null;
  return (
    <FormGrid>
      <DateField name="approvedAt" label="تاریخ تصویب" />
      <TextField name="approvalRef" label="مرجع / شماره‌ی مصوبه" maxLength={300} />
    </FormGrid>
  );
}

/** Create (no `item`) or edit an annual plan with its macro and holding targets. */
export function PlanForm({
  item,
  year,
  holdings,
}: {
  item?: PlanDto;
  year: number;
  holdings: SelectOption[];
}) {
  const back = item ? `${PLANS_HREF}/${item.id}` : PLANS_HREF;
  return (
    <ResourceForm
      schema={planSchema}
      defaultValues={{
        year: String(item?.year ?? year),
        title: item?.title ?? `برنامه‌ی آموزش و توسعه‌ی سال ${year}`,
        status: item?.status ?? "draft",
        approvedAt: item?.approvedAt ?? "",
        approvalRef: item?.approvalRef ?? "",
        targetHoursPerPerson: String(item?.targetHoursPerPerson ?? DEFAULT_TARGET_HOURS),
        targetParticipationPercent: String(item?.targetParticipationPercent ?? DEFAULT_TARGET_PARTICIPATION),
        budget: item?.budget == null ? "" : String(item.budget),
        description: item?.description ?? "",
        targets:
          item?.targets.map((t) => ({
            orgUnitId: t.orgUnitId,
            targetHoursPerPerson: String(t.targetHoursPerPerson),
            targetParticipationPercent: String(t.targetParticipationPercent),
          })) ?? [],
      }}
      action={item ? { url: `${PLANS_API}/${item.id}`, method: "PUT" } : { url: PLANS_API, method: "POST" }}
      redirectTo={(res) => `${PLANS_HREF}/${res.item?.id ?? item?.id ?? ""}`}
      cancelHref={back}
    >
      <FormGrid cols={3}>
        <NumberField name="year" label="سال (شمسی)" required />
        <TextField name="title" label="عنوان" required maxLength={200} />
        <SelectField name="status" label="وضعیت" required options={opts(PLAN_STATUSES)} />
      </FormGrid>
      <Approval />
      <h3 className="mt-2 border-b border-border pb-2 text-sm font-bold">هدف‌های کلان</h3>
      <FormGrid cols={3}>
        <NumberField
          name="targetHoursPerPerson"
          label="سرانه‌ی ساعت آموزش (ساعت در سال)"
          required
          hint="برای هر نفر از جامعه‌ی هدف؛ هدف نفر-ساعت = سرانه × جامعه"
        />
        <NumberField
          name="targetParticipationPercent"
          label="درصد مشارکت هدف"
          required
          hint="سهم افرادی که دست‌کم در یک دوره شرکت کرده‌اند (شاخص بلوغ)"
        />
        <NumberField name="budget" label="بودجه‌ی کل (ریال)" hint="خالی = جمع بودجه‌ی ردیف‌ها" />
      </FormGrid>
      <TextareaField name="description" label="اولویت‌ها و جهت‌گیری‌های سال" rows={3} />
      <RowListField
        name="targets"
        label="هدف اختصاصی هلدینگ‌ها"
        hint="برای هلدینگ‌هایی که هدف متفاوتی دارند؛ بقیه هدف کلان را دارند"
        addLabel="هلدینگ"
        newRow={{
          orgUnitId: "",
          targetHoursPerPerson: String(DEFAULT_TARGET_HOURS),
          targetParticipationPercent: String(DEFAULT_TARGET_PARTICIPATION),
        }}
        emptyText="همه‌ی هلدینگ‌ها هدف کلان را دارند"
      >
        {(p) => (
          <div className="grid gap-3 sm:grid-cols-[minmax(0,3fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <SelectField name={`${p}.orgUnitId`} label="هلدینگ" required options={holdings} />
            <NumberField name={`${p}.targetHoursPerPerson`} label="سرانه‌ی ساعت" required />
            <NumberField name={`${p}.targetParticipationPercent`} label="مشارکت ٪" required />
          </div>
        )}
      </RowListField>
    </ResourceForm>
  );
}

/** A planned course of a plan. */
export function PlanItemForm({
  planId,
  item,
  courses,
}: {
  planId: string;
  item?: PlanItemDto;
  courses: SelectOption[];
}) {
  const back = `${PLANS_HREF}/${planId}`;
  return (
    <ResourceForm
      schema={planItemSchema}
      defaultValues={{
        planId,
        courseId: item?.course.id ?? "",
        quarter: item?.quarter == null ? "" : String(item.quarter),
        plannedRuns: String(item?.plannedRuns ?? 1),
        plannedParticipants: String(item?.plannedParticipants ?? ""),
        plannedBudget: item?.plannedBudget == null ? "" : String(item.plannedBudget),
        priority: item?.priority ?? "normal",
        origin: item?.origin ?? "other",
        note: item?.note ?? "",
      }}
      action={
        item
          ? { url: `${PLAN_ITEMS_API}/${item.id}`, method: "PUT" }
          : { url: PLAN_ITEMS_API, method: "POST" }
      }
      redirectTo={back}
      cancelHref={back}
    >
      <FormGrid>
        <SelectField name="courseId" label="دوره" required options={courses} disabled={!!item} />
        <SelectField name="quarter" label="فصل" options={QUARTER_OPTIONS} placeholder="طول سال" />
        <NumberField name="plannedRuns" label="تعداد اجرا" required />
        <NumberField name="plannedParticipants" label="تعداد نفر" required />
        <NumberField name="plannedBudget" label="بودجه (ریال)" />
        <SelectField name="priority" label="اولویت" required options={opts(PRIORITIES)} />
        <SelectField name="origin" label="منشأ نیاز" required options={opts(ORIGINS)} />
      </FormGrid>
      <TextareaField name="note" label="توضیح" rows={2} />
    </ResourceForm>
  );
}
