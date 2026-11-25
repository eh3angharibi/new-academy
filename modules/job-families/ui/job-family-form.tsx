"use client";

import { CheckboxField, NumberField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import { FAMILIES_API, FAMILIES_HREF } from "@/modules/positions/paths";
import { jobFamilySchema, type JobFamilyDto } from "../schema";

/** Create (no `item`) or edit a job family. */
export function JobFamilyForm({ item }: { item?: JobFamilyDto }) {
  return (
    <ResourceForm
      schema={jobFamilySchema}
      defaultValues={{
        name: item?.name ?? "",
        description: item?.description ?? "",
        sortOrder: String(item?.sortOrder ?? 0),
        isActive: item?.isActive ?? true,
      }}
      action={
        item ? { url: `${FAMILIES_API}/${item.id}`, method: "PUT" } : { url: FAMILIES_API, method: "POST" }
      }
      redirectTo={FAMILIES_HREF}
      cancelHref={FAMILIES_HREF}
    >
      <FormGrid>
        <TextField name="name" label="نام گروه شغلی" required maxLength={150} autoFocus />
        <NumberField name="sortOrder" label="ترتیب نمایش" />
      </FormGrid>
      <TextareaField name="description" label="شرح" rows={3} />
      <CheckboxField
        name="isActive"
        label="گروه شغلی فعال باشد"
        hint="گروه غیرفعال برای عنوان‌های جدید پیشنهاد نمی‌شود ولی عنوان‌های قبلی دست نمی‌خورند"
      />
    </ResourceForm>
  );
}
