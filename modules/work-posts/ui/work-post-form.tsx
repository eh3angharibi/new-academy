"use client";

import { CheckboxField, NumberField, SelectField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import { POSTS_API, structureHref } from "@/modules/positions/paths";
import { workPostSchema, type WorkPostDto } from "../schema";

/** Create (pass `orgUnitId`) or edit (pass `item`) a work post. */
export function WorkPostForm({
  item,
  orgUnitId,
  units,
  titles,
}: {
  item?: WorkPostDto;
  orgUnitId?: string;
  units: SelectOption[];
  titles: SelectOption[];
}) {
  const unit = item?.orgUnitId ?? orgUnitId ?? "";
  return (
    <ResourceForm
      schema={workPostSchema}
      defaultValues={{
        orgUnitId: unit,
        jobTitleId: item?.jobTitleId ?? "",
        code: item?.code ?? "",
        capacity: String(item?.capacity ?? 1),
        isTarget: item?.isTarget ?? false,
        notes: item?.notes ?? "",
        sortOrder: String(item?.sortOrder ?? 0),
        isActive: item?.isActive ?? true,
      }}
      action={item ? { url: `${POSTS_API}/${item.id}`, method: "PUT" } : { url: POSTS_API, method: "POST" }}
      redirectTo={(res) => structureHref((res.item as { orgUnitId?: string } | undefined)?.orgUnitId ?? unit)}
      cancelHref={structureHref(unit)}
    >
      <FormGrid>
        <SelectField name="orgUnitId" label="واحد سازمانی" required options={units} />
        <SelectField
          name="jobTitleId"
          label="عنوان شغل"
          required
          options={titles}
          hint={
            titles.length ? "عنوان از کاتالوگ سراسری شغل‌ها انتخاب می‌شود" : "ابتدا عنوان شغلی تعریف کنید"
          }
        />
      </FormGrid>
      <FormGrid cols={3}>
        <NumberField name="capacity" label="ظرفیت (تعداد نفر)" />
        <TextField name="code" label="کد پست" dir="ltr" maxLength={50} />
        <NumberField name="sortOrder" label="ترتیب نمایش" />
      </FormGrid>
      <TextareaField name="notes" label="توضیحات" rows={2} />
      <FormGrid>
        <CheckboxField
          name="isTarget"
          label="سمت هدف"
          hint="سمت مدیریتیِ مبنای جانشین‌پروری؛ انتصاب در آن نیازمند تأیید مرکز است"
        />
        <CheckboxField name="isActive" label="پست فعال باشد" />
      </FormGrid>
    </ResourceForm>
  );
}
