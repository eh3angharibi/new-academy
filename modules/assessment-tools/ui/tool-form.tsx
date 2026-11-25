"use client";

import { CheckboxField, NumberField, SelectField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import {
  TOOL_DIFFICULTIES,
  TOOL_FORMATS,
  TOOL_METHODS,
  TOOLS_API,
  TOOLS_HREF,
  optionsOf,
} from "@/modules/assessment-centers/kinds";
import { assessmentToolSchema, type AssessmentToolDto, type AssessmentToolInput } from "../schema";

/** Create (no `item`) or edit (`item`) one tool / exercise of the bank. */
export function AssessmentToolForm({
  item,
  competencies,
}: {
  item?: AssessmentToolDto;
  competencies: SelectOption[];
}) {
  return (
    <ResourceForm
      schema={assessmentToolSchema}
      defaultValues={{
        name: item?.name ?? "",
        method: item?.method ?? ("" as AssessmentToolInput["method"]),
        format: item?.format ?? "individual",
        difficulty: item?.difficulty ?? "simple",
        durationMinutes: item?.durationMinutes == null ? "" : String(item.durationMinutes),
        description: item?.description ?? "",
        competencyIds: item?.competencies.map((c) => c.id) ?? [],
        sortOrder: String(item?.sortOrder ?? 0),
        isActive: item?.isActive ?? true,
      }}
      action={item ? { url: `${TOOLS_API}/${item.id}`, method: "PUT" } : { url: TOOLS_API, method: "POST" }}
      redirectTo={TOOLS_HREF}
      cancelHref={TOOLS_HREF}
    >
      <FormGrid>
        <TextField
          name="name"
          label="نام ابزار / تمرین"
          required
          maxLength={150}
          autoFocus
          placeholder="مثلاً کارتابل مدیر مالی"
        />
        <SelectField name="method" label="روش" required options={optionsOf(TOOL_METHODS)} />
        <SelectField name="format" label="نوع اجرا" required options={optionsOf(TOOL_FORMATS)} />
        <SelectField name="difficulty" label="سطح دشواری" required options={optionsOf(TOOL_DIFFICULTIES)} />
        <NumberField name="durationMinutes" label="مدت (دقیقه)" />
      </FormGrid>
      <SelectField
        name="competencyIds"
        label="شایستگی‌هایی که می‌سنجد"
        multiple
        options={competencies}
        placeholder="انتخاب شایستگی‌ها"
        hint="پیش‌فرض ماتریس تمرین × شایستگی در هر کانون؛ در خود کانون قابل تغییر است"
      />
      <TextareaField name="description" label="شرح و دستورالعمل اجرا" rows={4} />
      <FormGrid>
        <NumberField name="sortOrder" label="ترتیب نمایش" />
        <CheckboxField name="isActive" label="فعال" hint="ابزار غیرفعال در کانون‌های جدید پیشنهاد نمی‌شود" />
      </FormGrid>
    </ResourceForm>
  );
}
