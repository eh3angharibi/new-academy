"use client";

import { useEffect } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { CheckboxField, NumberField, SelectField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { RowListField } from "@/components/form/row-list";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import { COMPETENCY_CATEGORIES, SCORING_MODES, competencyCategoryOf, scoringModeOf } from "../categories";
import { COMPETENCIES_API, COMPETENCIES_HREF } from "../constants";
import { competencySchema, type CompetencyDto, type CompetencyInput } from "../schema";

const CATEGORY_OPTIONS = COMPETENCY_CATEGORIES.map((c) => ({ value: c.value, label: c.label }));
const SCORING_OPTIONS = SCORING_MODES.map((s) => ({ value: s.value, label: s.label }));

/**
 * Explains the chosen category and scoring mode; until the user picks a scoring mode
 * themselves, it follows the category's default (e.g. «بافتار سازمانی» → توصیفی).
 */
function Hints() {
  const { setValue, getFieldState } = useFormContext<CompetencyInput>();
  const [category, scoring] = useWatch<CompetencyInput, ["category", "scoring"]>({
    name: ["category", "scoring"],
  });
  useEffect(() => {
    if (category && !getFieldState("scoring").isDirty) {
      setValue("scoring", competencyCategoryOf(category).defaultScoring);
    }
  }, [category, getFieldState, setValue]);
  return (
    <div className="-mt-2 flex flex-col gap-1 text-xs text-muted-foreground sm:col-span-2">
      {category && <p>دسته: {competencyCategoryOf(category).hint}</p>}
      {scoring && <p>سنجش: {scoringModeOf(scoring).hint}</p>}
    </div>
  );
}

/** Create (no `item`) or edit (`item`) one competency. */
export function CompetencyForm({ item, scales }: { item?: CompetencyDto; scales: SelectOption[] }) {
  return (
    <ResourceForm
      schema={competencySchema}
      defaultValues={{
        name: item?.name ?? "",
        code: item?.code ?? "",
        category: item?.category ?? ("" as CompetencyInput["category"]),
        scoring: item?.scoring ?? "scored",
        scaleId: item?.scaleId ?? "",
        description: item?.description ?? "",
        indicators: item?.indicators.map((text) => ({ text })) ?? [],
        sortOrder: String(item?.sortOrder ?? 0),
        isActive: item?.isActive ?? true,
      }}
      action={
        item
          ? { url: `${COMPETENCIES_API}/${item.id}`, method: "PUT" }
          : { url: COMPETENCIES_API, method: "POST" }
      }
      redirectTo={COMPETENCIES_HREF}
      cancelHref={COMPETENCIES_HREF}
    >
      <FormGrid>
        <TextField
          name="name"
          label="نام شایستگی"
          required
          maxLength={150}
          autoFocus
          placeholder="مثلاً ارتباط شفاهی متقاعدکننده"
        />
        <TextField
          name="code"
          label="کد"
          maxLength={30}
          dir="ltr"
          placeholder="COM-01"
          hint="اختیاری، یکتا"
        />
        <SelectField name="category" label="دسته" required options={CATEGORY_OPTIONS} />
        <SelectField name="scoring" label="نحوه‌ی سنجش" required options={SCORING_OPTIONS} />
        <Hints />
      </FormGrid>
      <SelectField
        name="scaleId"
        label="مقیاس سطح‌بندی"
        options={scales}
        placeholder="مقیاس پیش‌فرض"
        hint="خالی یعنی مقیاس پیش‌فرض؛ سطح فرد (مثلاً «متوسط») از روی نمره‌ی ۰ تا ۱۰۰ و همین مقیاس تعیین می‌شود"
      />
      <TextareaField name="description" label="تعریف" rows={3} />
      <RowListField
        name="indicators"
        label="شاخص‌های رفتاری"
        hint="رفتارهای قابل مشاهده‌ای که ارزیاب هنگام نمره‌دادن به آن‌ها توجه می‌کند"
        addLabel="شاخص جدید"
        newRow={{ text: "" }}
        emptyText="هنوز شاخصی اضافه نشده است"
      >
        {(p) => (
          <TextField
            name={`${p}.text`}
            label="شاخص"
            required
            maxLength={500}
            placeholder="مثلاً پیش از تصمیم، گزینه‌های جایگزین را بررسی می‌کند"
          />
        )}
      </RowListField>
      <FormGrid>
        <NumberField name="sortOrder" label="ترتیب نمایش" hint="عدد کوچک‌تر بالاتر نمایش داده می‌شود" />
        <CheckboxField
          name="isActive"
          label="فعال"
          hint="شایستگی غیرفعال در مدل‌های شایستگی جدید پیشنهاد نمی‌شود ولی در نتایج گذشته باقی می‌ماند"
        />
      </FormGrid>
    </ResourceForm>
  );
}
