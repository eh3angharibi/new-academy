"use client";

import { useWatch } from "react-hook-form";
import { CheckboxField, DateField, SelectField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import { ASSESSORS_API, ASSESSORS_HREF } from "@/modules/assessment-centers/kinds";
import { COMPETENCY_CATEGORIES } from "@/modules/competencies/categories";
import { assessorSchema, type AssessorDto, type AssessorInput } from "../schema";

const EXPERTISE_OPTIONS = COMPETENCY_CATEGORIES.map((c) => ({ value: c.value, label: c.label }));

/** The approval date matters only for assessors of psychological competencies. */
function PsychApproval() {
  const expertise = useWatch<AssessorInput, "expertise">({ name: "expertise" }) as string[] | undefined;
  if (!expertise?.includes("psychological")) return null;
  return (
    <DateField
      name="psychApprovedAt"
      label="تاریخ تأیید کارگروه روانشناسی"
      hint="ارزیاب شایستگی‌های روانشناختی باید صلاحیتش توسط کارگروه تخصصی روانشناسی تأیید شود"
    />
  );
}

/** Create (no `item`) or edit (`item`) one assessor of the bank. */
export function AssessorForm({
  item,
  users,
  people,
}: {
  item?: AssessorDto;
  users: SelectOption[];
  people: SelectOption[];
}) {
  return (
    <ResourceForm
      schema={assessorSchema}
      defaultValues={{
        firstName: item?.firstName ?? "",
        lastName: item?.lastName ?? "",
        mobile: item?.mobile ?? "",
        isExternal: item?.isExternal ?? false,
        organization: item?.organization ?? "",
        expertise: item?.expertise ?? [],
        psychApprovedAt: item?.psychApprovedAt ?? "",
        userId: item?.user?.id ?? "",
        personId: item?.person?.id ?? "",
        notes: item?.notes ?? "",
        isActive: item?.isActive ?? true,
      }}
      action={
        item ? { url: `${ASSESSORS_API}/${item.id}`, method: "PUT" } : { url: ASSESSORS_API, method: "POST" }
      }
      redirectTo={ASSESSORS_HREF}
      cancelHref={ASSESSORS_HREF}
    >
      <FormGrid>
        <TextField name="firstName" label="نام" required maxLength={60} autoFocus />
        <TextField name="lastName" label="نام خانوادگی" required maxLength={80} />
        <TextField name="mobile" label="موبایل" dir="ltr" inputMode="tel" placeholder="09XXXXXXXXX" />
        <TextField name="organization" label="سازمان / محل خدمت" maxLength={150} />
        <CheckboxField name="isExternal" label="ارزیاب خارج از بنیاد" />
      </FormGrid>
      <FormGrid>
        <SelectField
          name="expertise"
          label="حوزه‌های ارزیابی"
          multiple
          options={EXPERTISE_OPTIONS}
          placeholder="دسته‌های شایستگی که این ارزیاب می‌سنجد"
        />
        <PsychApproval />
      </FormGrid>
      <FormGrid>
        <SelectField
          name="userId"
          label="حساب کاربری (پنل ارزیاب)"
          options={users}
          placeholder="بدون حساب"
          hint="کاربرانی با نقش «ارزیاب»؛ با اتصال، ارزیاب می‌تواند خودش وارد پنل ارزیاب شود"
        />
        <SelectField
          name="personId"
          label="پرونده‌ی فرد در مرکز"
          options={people}
          placeholder="ندارد"
          hint="اگر ارزیاب از کارکنان بنیاد است؛ برای کنترل تعارض منافع"
        />
      </FormGrid>
      <TextareaField name="notes" label="توضیحات" rows={3} />
      <CheckboxField
        name="isActive"
        label="فعال"
        hint="ارزیاب غیرفعال در تیم کانون‌های جدید پیشنهاد نمی‌شود ولی در سوابق باقی می‌ماند"
      />
    </ResourceForm>
  );
}
