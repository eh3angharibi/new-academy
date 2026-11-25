"use client";

import { useWatch } from "react-hook-form";
import {
  CheckboxField,
  DateField,
  NumberField,
  SelectField,
  TextareaField,
  TextField,
} from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import { MANAGEMENT_LEVEL_OPTIONS } from "@/modules/job-titles/levels";
import { ENTRY_PATHS_API, ENTRY_PATHS_HREF } from "../constants";
import { ENTRY_KINDS, ENTRY_STATUSES, entryKindOf } from "../kinds";
import { entryPathSchema, type EntryPathDto, type EntryPathInput } from "../schema";

const KIND_OPTIONS = ENTRY_KINDS.map((k) => ({ value: k.value, label: k.label }));
const STATUS_OPTIONS = ENTRY_STATUSES.map((s) => ({ value: s.value, label: s.label }));

/** Explains the chosen kind under the select. */
function KindHint() {
  const kind = useWatch<EntryPathInput, "kind">({ name: "kind" });
  return kind ? <p className="-mt-2 text-xs text-muted-foreground">{entryKindOf(kind).hint}</p> : null;
}

/** Create (no `item`) or edit (`item`) one entry path. */
export function EntryPathForm({ item, families }: { item?: EntryPathDto; families: SelectOption[] }) {
  const back = item ? `${ENTRY_PATHS_HREF}/${item.id}` : ENTRY_PATHS_HREF;
  return (
    <ResourceForm
      schema={entryPathSchema}
      defaultValues={{
        name: item?.name ?? "",
        code: item?.code ?? "",
        kind: item?.kind ?? ("" as EntryPathInput["kind"]),
        status: item?.status ?? "running",
        startDate: item?.startDate ?? "",
        endDate: item?.endDate ?? "",
        description: item?.description ?? "",
        familyIds: item?.families.map((f) => f.id) ?? [],
        levels: item?.levels.map(String) ?? [],
        sortOrder: String(item?.sortOrder ?? 0),
        isActive: item?.isActive ?? true,
      }}
      action={
        item
          ? { url: `${ENTRY_PATHS_API}/${item.id}`, method: "PUT" }
          : { url: ENTRY_PATHS_API, method: "POST" }
      }
      redirectTo={back}
      cancelHref={back}
    >
      <FormGrid>
        <TextField
          name="name"
          label="نام"
          required
          maxLength={150}
          autoFocus
          placeholder="مثلاً طرح استعدادیابی چمران ۲"
        />
        <TextField name="code" label="کد" maxLength={30} hint="کد کوتاه برای گزارش‌ها (اختیاری، یکتا)" />
        <div className="flex flex-col gap-4">
          <SelectField name="kind" label="نوع ورود" required options={KIND_OPTIONS} />
          <KindHint />
        </div>
        <SelectField name="status" label="وضعیت" required options={STATUS_OPTIONS} />
        <DateField name="startDate" label="تاریخ شروع" />
        <DateField name="endDate" label="تاریخ پایان" />
      </FormGrid>
      <FormGrid>
        <SelectField
          name="familyIds"
          label="گروه‌های شغلی هدف"
          multiple
          options={families}
          placeholder="همه‌ی گروه‌های شغلی"
          hint="خالی یعنی برای همه‌ی گروه‌ها؛ انتصاب و شایستگی‌ها فقط در گروه‌های هدف به این نحوه‌ی ورود وصل می‌شوند"
        />
        <SelectField
          name="levels"
          label="سطوح هدف"
          multiple
          options={MANAGEMENT_LEVEL_OPTIONS}
          placeholder="همه‌ی سطوح"
          hint="خالی یعنی همه‌ی سطوح"
        />
      </FormGrid>
      <TextareaField name="description" label="توضیحات" rows={3} />
      <FormGrid>
        <NumberField
          name="sortOrder"
          label="ترتیب نمایش"
          hint="عدد کوچک‌تر در فهرست‌ها بالاتر نمایش داده می‌شود"
        />
        <CheckboxField
          name="isActive"
          label="برای انتخاب‌های جدید در دسترس باشد"
          hint="مقدار غیرفعال در فرم‌ها پیشنهاد نمی‌شود ولی در سوابق قبلی باقی می‌ماند"
        />
      </FormGrid>
    </ResourceForm>
  );
}
