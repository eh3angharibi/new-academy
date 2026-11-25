"use client";

import { CheckboxField, NumberField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { RowListField } from "@/components/form/row-list";
import { FormGrid } from "@/components/ui/form-field";
import { RATING_SCALES_API, RATING_SCALES_HREF } from "../constants";
import { ratingScaleSchema, type RatingScaleDto, type RatingScaleInput } from "../schema";

/** A typical four-band scale for a new form. */
const STARTER: RatingScaleInput["levels"] = [
  { title: "مقدماتی", minScore: "0" },
  { title: "متوسط", minScore: "40" },
  { title: "پیشرفته", minScore: "60" },
  { title: "خبره", minScore: "80" },
];

/** Create (no `item`) or edit (`item`) one rating scale. */
export function RatingScaleForm({ item }: { item?: RatingScaleDto }) {
  return (
    <ResourceForm
      schema={ratingScaleSchema}
      defaultValues={{
        name: item?.name ?? "",
        description: item?.description ?? "",
        levels: item ? item.levels.map((l) => ({ title: l.title, minScore: String(l.minScore) })) : STARTER,
        isDefault: item?.isDefault ?? false,
        isActive: item?.isActive ?? true,
      }}
      action={
        item
          ? { url: `${RATING_SCALES_API}/${item.id}`, method: "PUT" }
          : { url: RATING_SCALES_API, method: "POST" }
      }
      redirectTo={RATING_SCALES_HREF}
      cancelHref={RATING_SCALES_HREF}
    >
      <TextField
        name="name"
        label="نام مقیاس"
        required
        maxLength={100}
        autoFocus
        placeholder="مثلاً مقیاس چهارسطحی"
      />
      <TextareaField name="description" label="توضیحات" rows={2} />
      <RowListField
        name="levels"
        label="سطوح"
        hint="هر سطح از «کف» خودش تا کف سطح بالاتر را می‌پوشاند؛ پایین‌ترین سطح از ۰ شروع می‌شود و بالاترین تا ۱۰۰ ادامه دارد. ترتیب سطوح از روی کف‌ها تعیین می‌شود."
        addLabel="سطح جدید"
        newRow={{ title: "", minScore: "" }}
        minRows={2}
      >
        {(p) => (
          <FormGrid>
            <TextField
              name={`${p}.title`}
              label="عنوان سطح"
              required
              maxLength={60}
              placeholder="مثلاً در حد انتظار"
            />
            <NumberField name={`${p}.minScore`} label="کف نمره (۰ تا ۱۰۰)" required />
          </FormGrid>
        )}
      </RowListField>
      <FormGrid>
        <CheckboxField
          name="isDefault"
          label="مقیاس پیش‌فرض"
          hint="شایستگی‌هایی که مقیاس اختصاصی ندارند با این مقیاس سطح‌بندی می‌شوند"
        />
        <CheckboxField
          name="isActive"
          label="برای انتخاب‌های جدید در دسترس باشد"
          hint="مقیاس غیرفعال در فرم‌ها پیشنهاد نمی‌شود ولی روی شایستگی‌های فعلی باقی می‌ماند"
        />
      </FormGrid>
    </ResourceForm>
  );
}
