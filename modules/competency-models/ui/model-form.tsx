"use client";

import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { CheckboxField, NumberField, SelectField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { RowListField } from "@/components/form/row-list";
import { Button } from "@/components/ui/button";
import { FormGrid } from "@/components/ui/form-field";
import { AddIcon } from "@/components/ui/icons";
import { Select, type SelectOption } from "@/components/ui/select";
import { notify } from "@/lib/notify";
import { parseNumber, toPersianDigits } from "@/lib/normalize";
import {
  COMPETENCY_CATEGORIES,
  competencyCategoryOf,
  scoringModeOf,
} from "@/modules/competencies/categories";
import { MANAGEMENT_LEVEL_OPTIONS } from "@/modules/job-titles/levels";
import { levelFor } from "@/modules/rating-scales/levels";
import { MODELS_API, MODELS_HREF } from "../rules";
import {
  competencyModelSchema,
  type CompetencyModelDto,
  type CompetencyModelInput,
  type CompetencyPick,
} from "../schema";

type Item = CompetencyModelInput["items"][number];
const CATEGORY_OPTIONS = COMPETENCY_CATEGORIES.map((c) => ({ value: c.value, label: c.label }));
const blankItem = (competencyId = ""): Item => ({
  competencyId,
  expectedScore: "",
  weight: "1",
  isRequired: true,
});

/** Under a row: the competency's scoring and the level its expected score falls into. */
function ItemHint({ prefix, picks }: { prefix: string; picks: Map<string, CompetencyPick> }) {
  const [id, score] = useWatch({ name: [`${prefix}.competencyId`, `${prefix}.expectedScore`] }) as [
    string,
    unknown,
  ];
  const c = picks.get(id);
  if (!c) return null;
  const n = parseNumber(score);
  const level = c.scoring === "scored" ? levelFor(c.levels, n) : null;
  return (
    <p className="text-xs text-muted-foreground">
      {competencyCategoryOf(c.category).label} · {scoringModeOf(c.scoring).label}
      {c.scoring === "scored"
        ? level
          ? ` · سطح مورد انتظار: ${level.title}`
          : ""
        : " · نمره‌ی مورد انتظار ندارد"}
    </p>
  );
}

/** Appends every active competency of a category that is not in the model yet. */
function AddCategory({ picks }: { picks: CompetencyPick[] }) {
  const { getValues, setValue } = useFormContext<CompetencyModelInput>();
  const [category, setCategory] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-end gap-2 rounded-lg bg-surface-muted p-3">
      <div className="flex min-w-56 flex-1 flex-col gap-1">
        <span className="text-xs text-muted-foreground">افزودن یک‌جای همه‌ی شایستگی‌های یک دسته</span>
        <Select
          options={CATEGORY_OPTIONS}
          value={category}
          onChange={(v) => setCategory(v)}
          placeholder="دسته"
        />
      </div>
      <Button
        type="button"
        variant="outline"
        icon={<AddIcon />}
        disabled={!category}
        onClick={() => {
          const items = getValues("items");
          const have = new Set(items.map((i) => i.competencyId));
          const add = picks.filter((p) => p.category === category && !have.has(p.value));
          if (!add.length) return notify.info("همه‌ی شایستگی‌های این دسته در مدل هست");
          setValue("items", [...items.filter((i) => i.competencyId), ...add.map((p) => blankItem(p.value))], {
            shouldDirty: true,
          });
          notify.success(`${toPersianDigits(add.length)} شایستگی اضافه شد؛ نمره‌ی مورد انتظار را وارد کنید`);
        }}
      >
        افزودن همه
      </Button>
    </div>
  );
}

/** Create (no `item`) or edit a draft (`item`) competency model. */
export function CompetencyModelForm({
  item,
  families,
  entryPaths,
  picks,
}: {
  item?: CompetencyModelDto;
  families: SelectOption[];
  entryPaths: SelectOption[];
  picks: CompetencyPick[];
}) {
  const pickMap = new Map(picks.map((p) => [p.value, p]));
  const options = picks.map((p) => ({
    value: p.value,
    label: `${p.label} — ${competencyCategoryOf(p.category).label}`,
  }));
  const back = item ? `${MODELS_HREF}/${item.id}` : MODELS_HREF;
  return (
    <ResourceForm
      schema={competencyModelSchema}
      defaultValues={{
        name: item?.name ?? "",
        familyId: item?.family?.id ?? "",
        levels: item?.levels.map(String) ?? [],
        entryPathId: item?.entryPath?.id ?? "",
        description: item?.description ?? "",
        items:
          item?.items.map((it) => ({
            competencyId: it.competencyId,
            expectedScore: it.expectedScore === null ? "" : String(it.expectedScore),
            weight: String(it.weight),
            isRequired: it.isRequired,
          })) ?? [],
      }}
      action={item ? { url: `${MODELS_API}/${item.id}`, method: "PUT" } : { url: MODELS_API, method: "POST" }}
      redirectTo={(res) => `${MODELS_HREF}/${res.item?.id ?? item?.id ?? ""}`}
      cancelHref={back}
    >
      <FormGrid>
        <TextField
          name="name"
          label="نام مدل"
          required
          maxLength={150}
          autoFocus
          placeholder="مثلاً مدل شایستگی مدیران مالی"
        />
        <SelectField
          name="entryPathId"
          label="نحوه‌ی ورود"
          options={entryPaths}
          placeholder="عمومی (همه‌ی نحوه‌های ورود)"
          hint="خالی = مدل عمومی؛ با انتخاب یک طرح/کانون، این مدل برای همان طرح جایگزین مدل عمومی می‌شود"
        />
        <SelectField
          name="familyId"
          label="گروه شغلی"
          options={families}
          placeholder="همه‌ی گروه‌های شغلی"
          hint="خالی = برای همه‌ی گروه‌ها (وقتی گروه، مدل اختصاصی ندارد)"
        />
        <SelectField
          name="levels"
          label="سطوح"
          multiple
          options={MANAGEMENT_LEVEL_OPTIONS}
          placeholder="همه‌ی سطوح"
        />
      </FormGrid>
      <TextareaField name="description" label="توضیحات" rows={2} />
      <AddCategory picks={picks} />
      <RowListField
        name="items"
        label="شایستگی‌ها و نمره‌ی مورد انتظار"
        hint="نمره‌ی ۰ تا ۱۰۰؛ سطح کیفی از مقیاس هر شایستگی خودکار تعیین می‌شود. شایستگی‌های دروازه و توصیفی نمره‌ی مورد انتظار ندارند."
        addLabel="شایستگی"
        newRow={blankItem()}
        emptyText="هنوز شایستگی‌ای اضافه نشده است"
      >
        {(p) => (
          <div className="flex flex-col gap-2">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,3fr)_minmax(0,1fr)_minmax(0,1fr)]">
              <SelectField name={`${p}.competencyId`} label="شایستگی" required options={options} />
              <NumberField name={`${p}.expectedScore`} label="نمره‌ی مورد انتظار" />
              <NumberField name={`${p}.weight`} label="وزن (۱ تا ۱۰)" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <ItemHint prefix={p} picks={pickMap} />
              <CheckboxField name={`${p}.isRequired`} label="الزامی" />
            </div>
          </div>
        )}
      </RowListField>
    </ResourceForm>
  );
}
