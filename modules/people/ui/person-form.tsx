"use client";

import { useEffect } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import {
  CheckboxField,
  FileField,
  NumberField,
  SelectField,
  TextareaField,
  TextField,
} from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import { FileIcon, ImageAddIcon } from "@/components/ui/icons";
import type { SelectOption } from "@/components/ui/select";
import type { PersonVocabularyOption } from "@/modules/person-vocabulary/schema";
import {
  EMPLOYMENT_STATUSES,
  PEOPLE_API,
  PEOPLE_HREF,
  PERSON_FILE_SLOTS,
  PERSON_VOCABULARY_FIELDS,
  personFileHref,
} from "../constants";
import { personSchema, type PersonDto, type PersonFormOptions, type PersonInput } from "../schema";

const toOptions = (items: PersonVocabularyOption[]): SelectOption[] =>
  items.map((o) => ({ value: o.value, label: o.isActive ? o.label : `${o.label} (غیرفعال)` }));

/** County list follows the chosen province; a county of another province is cleared. */
function CountyField({ counties }: { counties: PersonVocabularyOption[] }) {
  const { control, getValues, setValue } = useFormContext<PersonInput>();
  const provinceId = useWatch({ control, name: "provinceId" });
  const options = counties.filter((c) => provinceId && c.parentId === provinceId);
  useEffect(() => {
    const county = getValues("countyId");
    if (county && !counties.some((c) => c.value === county && c.parentId === provinceId)) {
      setValue("countyId", null);
    }
  }, [provinceId, counties, getValues, setValue]);
  return (
    <SelectField
      name="countyId"
      label="شهرستان"
      options={toOptions(options)}
      disabled={!provinceId}
      placeholder={provinceId ? "انتخاب کنید…" : "ابتدا استان را انتخاب کنید"}
    />
  );
}

function Fields({
  person,
  options,
  maxBytes,
}: {
  person?: PersonDto;
  options: PersonFormOptions;
  maxBytes: number;
}) {
  const file = (slot: "photo" | "resume") => ({
    uploadUrl: `${PEOPLE_API}/uploads`,
    fields: { slot },
    mimes: PERSON_FILE_SLOTS[slot].mimes,
    maxBytes,
    savedHref: person ? personFileHref(person.id, slot) : null,
  });
  return (
    <div className="flex flex-col gap-4">
      <FormGrid>
        <TextField name="firstName" label="نام" required autoComplete="off" />
        <TextField name="lastName" label="نام خانوادگی" required autoComplete="off" />
      </FormGrid>
      <FormGrid cols={3}>
        <TextField name="nationalId" label="کد ملی" dir="ltr" inputMode="numeric" placeholder="۱۰ رقم" />
        <TextField
          name="mobile"
          label="شماره موبایل (اختیاری)"
          dir="ltr"
          inputMode="tel"
          placeholder="09XXXXXXXXX"
        />
        <NumberField name="age" label="سن" />
      </FormGrid>
      <TextareaField name="tenureNote" label="سابقه (متن)" rows={2} />
      <FormGrid>
        <FileField
          name="photoId"
          label={PERSON_FILE_SLOTS.photo.label}
          initial={person?.photo ?? null}
          title="عکس را اینجا بکشید یا انتخاب کنید"
          icon={<ImageAddIcon />}
          image
          {...file("photo")}
        />
        <FileField
          name="resumeId"
          label={PERSON_FILE_SLOTS.resume.label}
          initial={person?.resume ?? null}
          title="رزومه را اینجا بکشید یا انتخاب کنید"
          icon={<FileIcon />}
          tone="accent"
          {...file("resume")}
        />
      </FormGrid>
      <FormGrid cols={3}>
        {PERSON_VOCABULARY_FIELDS.map((f) =>
          f.field === "county" ? (
            <CountyField key={f.field} counties={options.county} />
          ) : (
            <SelectField
              key={f.field}
              name={`${f.field}Id`}
              label={f.label}
              options={toOptions(options[f.field])}
              placeholder="انتخاب کنید…"
            />
          ),
        )}
        <SelectField
          name="employmentStatus"
          label="وضعیت اشتغال (کلی)"
          required
          options={EMPLOYMENT_STATUSES}
        />
      </FormGrid>
      <CheckboxField
        name="isActive"
        label="رکورد فعال"
        hint="رکورد غیرفعال حذف نمی‌شود و در فهرست با وضعیت «غیرفعال» دیده می‌شود"
      />
    </div>
  );
}

function defaults(p?: PersonDto): PersonInput {
  const vocab = Object.fromEntries(
    PERSON_VOCABULARY_FIELDS.map((f) => [`${f.field}Id`, p?.[`${f.field}Id`] ?? ""]),
  );
  return {
    firstName: p?.firstName ?? "",
    lastName: p?.lastName ?? "",
    nationalId: p?.nationalId ?? "",
    mobile: p?.mobile ?? "",
    age: p?.age != null ? String(p.age) : "",
    tenureNote: p?.tenureNote ?? "",
    employmentStatus: p?.employmentStatus ?? "employed",
    photoId: p?.photo?.id ?? null,
    resumeId: p?.resume?.id ?? null,
    isActive: p?.isActive ?? true,
    ...vocab,
  } as PersonInput;
}

/** Create (no `person`) or edit a person profile. */
export function PersonForm({
  person,
  options,
  maxBytes,
}: {
  person?: PersonDto;
  options: PersonFormOptions;
  maxBytes: number;
}) {
  return (
    <ResourceForm
      schema={personSchema}
      defaultValues={defaults(person)}
      action={
        person ? { url: `${PEOPLE_API}/${person.id}`, method: "PUT" } : { url: PEOPLE_API, method: "POST" }
      }
      redirectTo={(res) => `${PEOPLE_HREF}/${person?.id ?? res.item?.id ?? ""}`}
      cancelHref={person ? `${PEOPLE_HREF}/${person.id}` : PEOPLE_HREF}
    >
      <Fields person={person} options={options} maxBytes={maxBytes} />
    </ResourceForm>
  );
}
