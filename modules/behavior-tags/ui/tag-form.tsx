"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { CheckboxField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormField, FormGrid } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import {
  behaviorTagSchema,
  DEFAULT_TAG_COLOR,
  TAG_COLOR_PATTERN,
  TAGS_API,
  TAGS_HREF,
  type BehaviorTagDto,
} from "../schema";
import { TagChip } from "./tag-chip";

function TagColorFields() {
  const { control, setValue } = useFormContext<{ name: string; color?: string }>();
  const rawColor = useWatch({ control, name: "color" }) ?? "";
  const name = useWatch({ control, name: "name" });
  const color = TAG_COLOR_PATTERN.test(rawColor.trim()) ? rawColor.trim() : DEFAULT_TAG_COLOR;
  return (
    <div className="flex flex-wrap items-end gap-3">
      <FormField name="colorPicker" label="انتخاب رنگ">
        {(a11y) => (
          <Input
            {...a11y}
            type="color"
            value={color.toLowerCase()}
            onChange={(event) =>
              setValue("color", event.target.value, { shouldDirty: true, shouldValidate: true })
            }
            className="w-16 cursor-pointer px-1 py-1"
          />
        )}
      </FormField>
      <TextField name="color" label="کد رنگ" maxLength={7} dir="ltr" className="w-28" />
      <div className="flex min-w-0 max-w-full flex-col items-start gap-1.5 pb-1">
        <span className="text-xs text-muted-foreground">پیش‌نمایش</span>
        <TagChip name={name?.trim() || "برچسب رفتاری"} color={color} />
      </div>
    </div>
  );
}

export function BehaviorTagForm({ tag, categories }: { tag?: BehaviorTagDto; categories: string[] }) {
  return (
    <ResourceForm
      schema={behaviorTagSchema}
      defaultValues={{
        name: tag?.name ?? "",
        color: tag?.color ?? DEFAULT_TAG_COLOR,
        category: tag?.category ?? "",
        isActive: tag?.isActive ?? true,
      }}
      action={tag ? { url: `${TAGS_API}/${tag.id}`, method: "PUT" } : { url: TAGS_API, method: "POST" }}
      redirectTo={TAGS_HREF}
      cancelHref={TAGS_HREF}
    >
      <FormGrid>
        <TextField name="name" label="نام برچسب" required maxLength={100} autoFocus />
        <TextField
          name="category"
          label="دسته‌بندی"
          maxLength={80}
          list={categories.length ? "behavior-tag-categories" : undefined}
          placeholder="مثل مهارت‌های ارتباطی"
        />
      </FormGrid>
      {categories.length > 0 && (
        <datalist id="behavior-tag-categories">
          {categories.map((category) => (
            <option key={category} value={category} />
          ))}
        </datalist>
      )}
      <TagColorFields />
      <CheckboxField
        name="isActive"
        label="برچسب فعال باشد"
        hint="برچسب غیرفعال در سوابق افراد دیده می‌شود و برای ثبت جدید قابل انتخاب نیست."
      />
    </ResourceForm>
  );
}
