"use client";

import { CheckboxField, NumberField, SelectField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import {
  vocabularyHref,
  vocabularyKindByKey,
  vocabularyParentKind,
  type PersonVocabularyKey,
} from "../kinds";
import { personVocabularySchema, personVocabularyUpdateSchema, type PersonVocabularyDto } from "../schema";

function Fields({ kindKey, parentOptions }: { kindKey: PersonVocabularyKey; parentOptions: SelectOption[] }) {
  const kind = vocabularyKindByKey(kindKey)!;
  const parent = vocabularyParentKind(kind);
  return (
    <FormGrid>
      {parent && (
        <SelectField
          name="parentId"
          label={parent.label}
          required
          options={parentOptions}
          placeholder={`انتخاب ${parent.label}`}
          hint={
            parentOptions.length === 0 ? `ابتدا در بخش «${parent.listTitle}» مقدار تعریف کنید` : undefined
          }
        />
      )}
      <TextField name="name" label={`نام ${kind.label}`} required maxLength={150} autoFocus={!parent} />
      <NumberField
        name="sortOrder"
        label="ترتیب نمایش"
        hint="عدد کوچک‌تر در فهرست‌ها بالاتر نمایش داده می‌شود"
      />
      <CheckboxField
        name="isActive"
        label={`${kind.label} فعال باشد`}
        hint="مقدار غیرفعال برای انتخاب‌های جدید نمایش داده نمی‌شود ولی در سوابق قبلی باقی می‌ماند"
      />
    </FormGrid>
  );
}

/**
 * Create (pass `kindKey`) or edit (pass `item`) one vocabulary value. `parentOptions` is needed
 * only for hierarchical kinds (county → province options).
 */
export function VocabularyForm({
  kindKey,
  item,
  parentOptions = [],
}: {
  kindKey: PersonVocabularyKey;
  item?: PersonVocabularyDto;
  parentOptions?: SelectOption[];
}) {
  const kind = vocabularyKindByKey(kindKey)!;
  const fields = <Fields kindKey={kindKey} parentOptions={parentOptions} />;
  if (item) {
    return (
      <ResourceForm
        schema={personVocabularyUpdateSchema}
        defaultValues={{
          name: item.name,
          parentId: item.parentId ?? "",
          sortOrder: String(item.sortOrder),
          isActive: item.isActive,
        }}
        action={{ url: `/api/admin/person-vocabulary/${item.id}`, method: "PUT" }}
        redirectTo={vocabularyHref(kind, item.id)}
        cancelHref={vocabularyHref(kind, item.id)}
      >
        {fields}
      </ResourceForm>
    );
  }
  return (
    <ResourceForm
      schema={personVocabularySchema}
      defaultValues={{ kind: kind.key, name: "", parentId: "", sortOrder: "0", isActive: true }}
      action={{ url: "/api/admin/person-vocabulary", method: "POST" }}
      redirectTo={vocabularyHref(kind)}
      cancelHref={vocabularyHref(kind)}
    >
      {fields}
    </ResourceForm>
  );
}
