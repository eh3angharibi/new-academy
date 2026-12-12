"use client";

import { SelectField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import { TAG_SOURCE_LABELS, type TagSource } from "../access";
import { personTagsApi, recordTagsSchema, type BehaviorTagDto } from "../schema";

export function RecordTagsForm({
  personId,
  tags,
  sources,
}: {
  personId: string;
  tags: BehaviorTagDto[];
  sources: TagSource[];
}) {
  return (
    <ResourceForm
      schema={recordTagsSchema}
      defaultValues={{ source: sources.length === 1 ? sources[0] : undefined, tagIds: [] }}
      action={{ url: personTagsApi(personId), method: "POST" }}
      submitLabel="ثبت برچسب"
    >
      <FormGrid>
        {sources.length > 1 && (
          <SelectField
            name="source"
            label="واحد ثبت‌کننده"
            options={sources.map((value) => ({ value, label: TAG_SOURCE_LABELS[value] }))}
            required
          />
        )}
        <SelectField
          name="tagIds"
          label="برچسب‌های قابل ثبت"
          options={tags.map(({ id, name }) => ({ value: id, label: name }))}
          multiple
          required
        />
      </FormGrid>
    </ResourceForm>
  );
}
