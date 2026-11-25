"use client";

import { useWatch } from "react-hook-form";
import { CheckboxField, DateField, SelectField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { RowListField } from "@/components/form/row-list";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import { AC_HREF, CANDIDATE_STATUSES, CANDIDATES_API, optionsOf } from "@/modules/assessment-centers/kinds";
import { candidateSchema, type CandidateDto } from "../schema";

/** The acquaintance note is asked only when a conflict is declared. */
function ConflictNote({ prefix }: { prefix: string }) {
  const has = useWatch({ name: `${prefix}.hasConflict` }) as boolean | undefined;
  return has ? (
    <TextField
      name={`${prefix}.conflictNote`}
      label="نوع آشنایی"
      required
      maxLength={500}
      placeholder="مثلاً همکار مستقیم در سال ۱۴۰۲"
    />
  ) : null;
}

export type CandidateFormOptions = {
  people: SelectOption[];
  jobTitles: SelectOption[];
  units: SelectOption[];
  /** Rating members of the centre team. */
  assessors: SelectOption[];
};

/** Nominate a person to a centre (no `item`) or edit the nomination. */
export function CandidateForm({
  centerId,
  item,
  options,
}: {
  centerId: string;
  item?: CandidateDto;
  options: CandidateFormOptions;
}) {
  const back = `${AC_HREF}/${centerId}`;
  return (
    <ResourceForm
      schema={candidateSchema}
      defaultValues={{
        centerId,
        personId: item?.person.id ?? "",
        targetJobTitleId: item?.targetJobTitle.id ?? "",
        targetUnitId: item?.targetUnit?.id ?? "",
        nominatingUnitId: item?.nominatingUnit?.id ?? "",
        nominationLetterNo: item?.nominationLetterNo ?? "",
        nominationLetterDate: item?.nominationLetterDate ?? "",
        status: item?.status ?? "nominated",
        note: item?.note ?? "",
        assessors:
          item?.assessors.map((a) => ({
            assessorId: a.assessorId,
            hasConflict: a.hasConflict,
            conflictNote: a.conflictNote ?? "",
          })) ?? [],
      }}
      action={
        item
          ? { url: `${CANDIDATES_API}/${item.id}`, method: "PUT" }
          : { url: CANDIDATES_API, method: "POST" }
      }
      redirectTo={back}
      cancelHref={back}
    >
      <FormGrid>
        <SelectField
          name="personId"
          label="فرد"
          required
          options={options.people}
          hint="فرد باید در «پروفایل افراد» ثبت شده باشد"
        />
        <SelectField name="status" label="وضعیت" required options={optionsOf(CANDIDATE_STATUSES)} />
        <SelectField
          name="targetJobTitleId"
          label="سمت هدف (عنوان شغل)"
          required
          options={options.jobTitles}
          hint="گروه شغلی و سطح این عنوان، مدل شایستگی فرد را تعیین می‌کند"
        />
        <SelectField name="targetUnitId" label="واحد سمت هدف" options={options.units} placeholder="نامشخص" />
        <SelectField
          name="nominatingUnitId"
          label="معرفی‌کننده (هلدینگ / شرکت)"
          options={options.units}
          placeholder="نامشخص"
        />
        <TextField name="nominationLetterNo" label="شماره‌ی نامه‌ی معرفی" maxLength={60} />
        <DateField name="nominationLetterDate" label="تاریخ نامه‌ی معرفی" />
      </FormGrid>
      <RowListField
        name="assessors"
        label="ارزیابان این فرد"
        hint="از اعضای تیم همین کانون. ارزیابی که با فرد آشنایی قبلی دارد باید «تعارض منافع» را اعلام کند تا برای او نمره ثبت نکند."
        addLabel="ارزیاب"
        newRow={{ assessorId: "", hasConflict: false, conflictNote: "" }}
        emptyText={
          options.assessors.length ? "هنوز ارزیابی تخصیص داده نشده است" : "ابتدا تیم کانون را تعیین کنید"
        }
      >
        {(p) => (
          <div className="flex flex-col gap-3">
            <FormGrid>
              <SelectField name={`${p}.assessorId`} label="ارزیاب" required options={options.assessors} />
              <CheckboxField
                name={`${p}.hasConflict`}
                label="تعارض منافع (آشنایی قبلی با فرد)"
                hint="در صورت تعارض، ارزیاب برای این فرد نمره ثبت نمی‌کند"
              />
            </FormGrid>
            <ConflictNote prefix={p} />
          </div>
        )}
      </RowListField>
      <TextareaField name="note" label="توضیحات" rows={2} />
    </ResourceForm>
  );
}
