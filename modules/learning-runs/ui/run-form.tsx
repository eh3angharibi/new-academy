"use client";

import { useEffect } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { DateField, NumberField, SelectField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import { DELIVERY_MODES } from "@/modules/learning-courses/kinds";
import { EDITABLE_RUN_STATUSES, RUNS_API, RUNS_HREF, optionsOf } from "../kinds";
import {
  runSchema,
  type RunCourseOption,
  type RunDto,
  type RunInput,
  type RunPlanItemOption,
} from "../schema";

const DELIVERY_OPTIONS = DELIVERY_MODES.map((d) => ({ value: d.value, label: d.label }));
const STATUS_OPTIONS = optionsOf(EDITABLE_RUN_STATUSES);

/** On a new run, picking a course pre-fills delivery and instructor from the catalogue. */
function CoursePrefill({ courses }: { courses: RunCourseOption[] }) {
  const { setValue, getValues } = useFormContext<RunInput>();
  const courseId = useWatch<RunInput, "courseId">({ name: "courseId" });
  useEffect(() => {
    const c = courses.find((x) => x.value === courseId);
    if (!c) return;
    setValue("delivery", c.delivery, { shouldDirty: true });
    if (!getValues("instructor") && c.instructor) setValue("instructor", c.instructor, { shouldDirty: true });
  }, [courseId, courses, setValue, getValues]);
  return null;
}

/** Rows of open annual plans for the chosen course; a row from another course is cleared. */
function PlanItemField({ planItems }: { planItems: RunPlanItemOption[] }) {
  const { setValue, getValues } = useFormContext<RunInput>();
  const courseId = useWatch<RunInput, "courseId">({ name: "courseId" });
  const options = planItems.filter((p) => p.courseId === courseId);
  useEffect(() => {
    const cur = getValues("planItemId");
    if (cur && !planItems.some((p) => p.value === cur && p.courseId === courseId)) setValue("planItemId", "");
  }, [courseId, planItems, getValues, setValue]);
  return (
    <SelectField
      name="planItemId"
      label="ردیف برنامه‌ی سالانه"
      options={options}
      placeholder={options.length ? "خارج از برنامه" : "این دوره در برنامه‌ی بازی نیست"}
      hint="تا اجرا در «برنامه در برابر اجرا» و نمای کلان حساب شود"
    />
  );
}

function CancelReason() {
  const status = useWatch<RunInput, "status">({ name: "status" });
  return status === "cancelled" ? (
    <TextareaField name="cancelReason" label="دلیل لغو" required rows={2} />
  ) : null;
}

/** Create (no `item`) or edit a course run. */
export function RunForm({
  item,
  courseId,
  planItemId,
  courses,
  entryPaths,
  planItems,
}: {
  item?: RunDto;
  /** Pre-selected course of a new run (`?course=`). */
  courseId?: string;
  /** Pre-selected plan row of a new run (`?planItem=`). */
  planItemId?: string;
  courses: RunCourseOption[];
  entryPaths: SelectOption[];
  planItems: RunPlanItemOption[];
}) {
  const back = item ? `${RUNS_HREF}/${item.id}` : RUNS_HREF;
  const preset = courses.find((c) => c.value === courseId);
  return (
    <ResourceForm
      schema={runSchema}
      defaultValues={{
        courseId: item?.course.id ?? preset?.value ?? "",
        code: item?.code ?? "",
        title: item?.title ?? "",
        entryPathId: item?.entryPath?.id ?? "",
        delivery: item?.delivery ?? preset?.delivery ?? ("" as RunInput["delivery"]),
        startDate: item?.startDate ?? "",
        endDate: item?.endDate ?? "",
        instructor: item?.instructor ?? preset?.instructor ?? "",
        location: item?.location ?? "",
        onlineUrl: item?.onlineUrl ?? "",
        capacity: item?.capacity == null ? "" : String(item.capacity),
        status: item?.status === "finished" ? "running" : (item?.status ?? "planned"),
        cancelReason: item?.cancelReason ?? "",
        note: item?.note ?? "",
        planItemId:
          item?.planItem?.id ??
          planItems.find((p) => p.value === planItemId && p.courseId === preset?.value)?.value ??
          "",
        cost: item?.cost == null ? "" : String(item.cost),
      }}
      action={item ? { url: `${RUNS_API}/${item.id}`, method: "PUT" } : { url: RUNS_API, method: "POST" }}
      redirectTo={(res) => `${RUNS_HREF}/${res.item?.id ?? item?.id ?? ""}`}
      cancelHref={back}
    >
      {!item && <CoursePrefill courses={courses} />}
      <FormGrid>
        <SelectField
          name="courseId"
          label="دوره"
          required
          options={courses}
          disabled={!!item}
          hint={item ? "دوره‌ی یک اجرا عوض نمی‌شود" : "معیارهای ارزشیابی دوره هنگام ساخت اجرا ثابت می‌شوند"}
        />
        <TextField
          name="title"
          label="عنوان اجرا"
          required
          maxLength={150}
          placeholder="مثلاً نوبت پاییز ۱۴۰۵ — تهران"
          hint="در هر دوره یکتا"
        />
        <TextField name="code" label="کد" maxLength={30} dir="ltr" hint="اختیاری، یکتا" />
        <SelectField
          name="entryPathId"
          label="نحوه‌ی ورود (طرح)"
          options={entryPaths}
          placeholder="بدون طرح"
          hint="طرح‌های نوع «توسعه و یادگیری»، برای گزارش‌ها"
        />
        <SelectField name="delivery" label="شیوه‌ی ارائه" required options={DELIVERY_OPTIONS} />
        <SelectField name="status" label="وضعیت" required options={STATUS_OPTIONS} />
        <DateField name="startDate" label="تاریخ شروع" />
        <DateField name="endDate" label="تاریخ پایان" />
        <TextField name="instructor" label="مدرس / منتور" maxLength={150} />
        <NumberField name="capacity" label="ظرفیت" hint="خالی یعنی بدون سقف" />
        <TextField name="location" label="مکان برگزاری" maxLength={300} />
        <TextField
          name="onlineUrl"
          label="لینک کلاس آنلاین"
          maxLength={1000}
          dir="ltr"
          placeholder="https://"
        />
        <PlanItemField planItems={planItems} />
        <NumberField name="cost" label="هزینه‌ی واقعی (ریال)" hint="برای مقایسه‌ی بودجه و هزینه در برنامه" />
      </FormGrid>
      <CancelReason />
      <TextareaField name="note" label="یادداشت" rows={2} />
    </ResourceForm>
  );
}
