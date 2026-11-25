"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { CheckboxField, NumberField, SelectField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { RowActions } from "@/components/resource/row-actions";
import { DataTable } from "@/components/ui/data-table";
import { LinkButton } from "@/components/ui/button";
import { FormGrid } from "@/components/ui/form-field";
import { EditIcon } from "@/components/ui/icons";
import { ActiveBadge, DetailList } from "@/components/ui/layout";
import { toPersianDigits } from "@/lib/normalize";
import { CRITERIA_API, CRITERIA_HREF, RESPONDENTS, optionsOf } from "@/modules/assessment-centers/kinds";
import { criterionSchema, type CriterionDto } from "../schema";

const respondentsText = (c: CriterionDto) =>
  c.respondentLabels.length ? c.respondentLabels.join("، ") : "همه";

/** Create (no `item`) or edit a quality criterion. */
export function CriterionForm({ item }: { item?: CriterionDto }) {
  return (
    <ResourceForm
      schema={criterionSchema}
      defaultValues={{
        title: item?.title ?? "",
        description: item?.description ?? "",
        maxScore: String(item?.maxScore ?? 10),
        respondents: item?.respondents ?? [],
        sortOrder: String(item?.sortOrder ?? 0),
        isActive: item?.isActive ?? true,
      }}
      action={
        item ? { url: `${CRITERIA_API}/${item.id}`, method: "PUT" } : { url: CRITERIA_API, method: "POST" }
      }
      redirectTo={CRITERIA_HREF}
      cancelHref={CRITERIA_HREF}
    >
      <TextField name="title" label="عنوان معیار" required maxLength={200} autoFocus />
      <TextareaField name="description" label="راهنما" rows={2} />
      <FormGrid>
        <NumberField name="maxScore" label="سقف نمره" hint="پس از ثبت پاسخ قابل تغییر نیست" />
        <SelectField
          name="respondents"
          label="پاسخ‌دهندگان"
          multiple
          options={optionsOf(RESPONDENTS)}
          placeholder="همه"
        />
        <NumberField name="sortOrder" label="ترتیب نمایش" />
        <CheckboxField name="isActive" label="فعال" hint="معیار غیرفعال در فرم‌های جدید نمی‌آید" />
      </FormGrid>
    </ResourceForm>
  );
}

const columns: ColumnDef<CriterionDto, unknown>[] = [
  { accessorKey: "title", header: "معیار", meta: { primary: true } },
  {
    accessorKey: "maxScore",
    header: "سقف",
    cell: ({ row }) => toPersianDigits(row.original.maxScore),
    meta: { className: "tabular-nums" },
  },
  { id: "respondents", header: "پاسخ‌دهندگان", accessorFn: (r) => respondentsText(r) },
  {
    accessorKey: "answers",
    header: "پاسخ‌ها",
    cell: ({ row }) => toPersianDigits(row.original.answers),
    meta: { className: "tabular-nums" },
  },
  {
    accessorKey: "isActive",
    header: "وضعیت",
    cell: ({ row }) => <ActiveBadge active={row.original.isActive} />,
    meta: { csv: (r) => (r.isActive ? "فعال" : "غیرفعال") },
  },
  {
    id: "actions",
    header: "عملیات",
    enableSorting: false,
    meta: { csv: false },
    cell: ({ row }) => (
      <RowActions
        baseHref={CRITERIA_HREF}
        apiUrl={CRITERIA_API}
        id={row.original.id}
        what={`معیار «${row.original.title}»`}
        canView={false}
      />
    ),
  },
];

export function CriterionTable({ rows }: { rows: CriterionDto[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      details={{
        title: (c) => c.title,
        render: (c) => (
          <div className="flex flex-col gap-3">
            <DetailList
              items={[
                { label: "سقف نمره", value: toPersianDigits(c.maxScore) },
                { label: "پاسخ‌دهندگان", value: respondentsText(c) },
                { label: "پاسخ‌های ثبت‌شده", value: toPersianDigits(c.answers) },
                { label: "وضعیت", value: <ActiveBadge active={c.isActive} /> },
              ]}
            />
            {c.description && <p className="whitespace-pre-line text-sm leading-7">{c.description}</p>}
          </div>
        ),
        footer: (c) => (
          <LinkButton href={`${CRITERIA_HREF}/${c.id}/edit`} icon={<EditIcon />}>
            ویرایش
          </LinkButton>
        ),
      }}
      rowNumbers
      exportName="center-review-criteria"
      getRowId={(r) => r.id}
      emptyMessage="هنوز معیاری تعریف نشده است"
    />
  );
}
