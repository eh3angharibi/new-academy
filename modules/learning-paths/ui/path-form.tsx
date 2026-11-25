"use client";

import { CheckboxField, NumberField, SelectField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { RowListField } from "@/components/form/row-list";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import { MANAGEMENT_LEVEL_OPTIONS } from "@/modules/job-titles/levels";
import { PATHS_API, PATHS_HREF } from "@/modules/learning-plans/kinds";
import { pathSchema, type PathDto } from "../schema";

/** Create (no `item`) or edit a learning path. */
export function PathForm({
  item,
  families,
  courses,
}: {
  item?: PathDto;
  families: SelectOption[];
  courses: SelectOption[];
}) {
  const back = item ? `${PATHS_HREF}/${item.id}` : PATHS_HREF;
  return (
    <ResourceForm
      schema={pathSchema}
      defaultValues={{
        name: item?.name ?? "",
        familyId: item?.family?.id ?? "",
        levels: item?.levels.map(String) ?? [],
        description: item?.description ?? "",
        steps:
          item?.steps.map((s) => ({
            courseId: s.courseId,
            stage: String(s.stage),
            isRequired: s.isRequired,
            note: s.note ?? "",
          })) ?? [],
        sortOrder: String(item?.sortOrder ?? 0),
        isActive: item?.isActive ?? true,
      }}
      action={item ? { url: `${PATHS_API}/${item.id}`, method: "PUT" } : { url: PATHS_API, method: "POST" }}
      redirectTo={(res) => `${PATHS_HREF}/${res.item?.id ?? item?.id ?? ""}`}
      cancelHref={back}
    >
      <TextField
        name="name"
        label="نام مسیر"
        required
        maxLength={150}
        autoFocus
        placeholder="مثلاً مسیر رشد مدیران میانی مالی"
      />
      <FormGrid>
        <SelectField name="familyId" label="گروه شغلی" options={families} placeholder="همه‌ی گروه‌های شغلی" />
        <SelectField
          name="levels"
          label="سطوح"
          multiple
          options={MANAGEMENT_LEVEL_OPTIONS}
          placeholder="همه‌ی سطوح"
          hint="افرادی که سمت جاری‌شان در این گروه و سطح است، مشمول مسیرند"
        />
      </FormGrid>
      <TextareaField name="description" label="هدف و شرح مسیر" rows={2} />
      <RowListField
        name="steps"
        label="گام‌ها"
        hint="دوره‌های هم‌مرحله موازی‌اند؛ دوره‌های الزامیِ مراحل قبل، پیش‌نیاز مراحل بعدند. شماره‌ی مراحل خودکار پشت‌سرهم می‌شود."
        addLabel="دوره"
        newRow={{ courseId: "", stage: "1", isRequired: true, note: "" }}
        emptyText="هنوز دوره‌ای اضافه نشده است"
      >
        {(p) => (
          <div className="flex flex-col gap-2">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,4fr)_minmax(0,1fr)]">
              <SelectField name={`${p}.courseId`} label="دوره" required options={courses} />
              <NumberField name={`${p}.stage`} label="مرحله" required />
            </div>
            <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,4fr)_auto]">
              <TextField name={`${p}.note`} label="توضیح" maxLength={300} />
              <CheckboxField name={`${p}.isRequired`} label="الزامی" />
            </div>
          </div>
        )}
      </RowListField>
      <FormGrid>
        <NumberField name="sortOrder" label="ترتیب نمایش" />
        <CheckboxField
          name="isActive"
          label="فعال"
          hint="مسیر غیرفعال در پیش‌نیازها، تقاضا و نمای کلان حساب نمی‌شود"
        />
      </FormGrid>
    </ResourceForm>
  );
}
