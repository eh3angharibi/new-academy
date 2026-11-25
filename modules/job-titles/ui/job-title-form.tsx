"use client";

import { CheckboxField, NumberField, SelectField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import { TITLES_API, TITLES_HREF } from "@/modules/positions/paths";
import { MANAGEMENT_LEVEL_OPTIONS } from "../levels";
import { jobTitleSchema, type JobTitleDto } from "../schema";

/** Create (no `item`) or edit a foundation-wide job title. */
export function JobTitleForm({
  item,
  families,
  defaultFamilyId,
}: {
  item?: JobTitleDto;
  families: SelectOption[];
  defaultFamilyId?: string;
}) {
  return (
    <ResourceForm
      schema={jobTitleSchema}
      defaultValues={{
        name: item?.name ?? "",
        familyId: item?.familyId ?? defaultFamilyId ?? "",
        level: item ? String(item.level) : "",
        description: item?.description ?? "",
        requirements: item?.requirements ?? "",
        minExperienceYears: item?.minExperienceYears != null ? String(item.minExperienceYears) : "",
        sortOrder: String(item?.sortOrder ?? 0),
        isActive: item?.isActive ?? true,
      }}
      action={item ? { url: `${TITLES_API}/${item.id}`, method: "PUT" } : { url: TITLES_API, method: "POST" }}
      redirectTo={TITLES_HREF}
      cancelHref={TITLES_HREF}
    >
      <FormGrid cols={3}>
        <TextField name="name" label="عنوان شغل" required maxLength={200} placeholder="مثلاً مدیر مالی" />
        <SelectField
          name="familyId"
          label="گروه شغلی"
          required
          options={families}
          hint={families.length ? undefined : "ابتدا در بخش «گروه‌های شغلی» مقدار تعریف کنید"}
        />
        <SelectField
          name="level"
          label="سطح"
          required
          options={MANAGEMENT_LEVEL_OPTIONS}
          hint="ارشد، میانی و پایه سطوح مدیریتی‌اند؛ کارشناسی در گواهینامه و جانشین‌پروری حساب نمی‌شود"
        />
      </FormGrid>
      <TextareaField name="description" label="شرح شغل" rows={3} />
      <FormGrid>
        <TextareaField
          name="requirements"
          label="شرایط احراز"
          rows={3}
          hint="مدرک و رشته‌های مرتبط، دوره‌ها و گواهی‌های لازم و …"
        />
        <div className="flex flex-col gap-4">
          <NumberField name="minExperienceYears" label="حداقل سابقه‌ی کار (سال)" />
          <NumberField name="sortOrder" label="ترتیب نمایش" />
        </div>
      </FormGrid>
      <CheckboxField name="isActive" label="عنوان شغلی فعال باشد" />
    </ResourceForm>
  );
}
