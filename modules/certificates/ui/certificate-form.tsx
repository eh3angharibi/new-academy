"use client";

import { useWatch } from "react-hook-form";
import { DateField, SelectField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import { CERT_LEVEL_OPTIONS, CERTS_API, CERTS_HREF } from "../kinds";
import { certificateSchema, type CertificateDto, type CertificateInput, type SourceOption } from "../schema";

/** Finalized results of the chosen person only. */
function SourceField({ sources }: { sources: SourceOption[] }) {
  const personId = useWatch<CertificateInput, "personId">({ name: "personId" });
  const options = sources.filter((s) => s.personId === personId);
  return (
    <SelectField
      name="candidateId"
      label="نتیجه‌ی نهایی‌شده‌ی کانون ارزیابی"
      options={options}
      disabled={!personId}
      placeholder={
        personId
          ? options.length
            ? "انتخاب نتیجه"
            : "این فرد نتیجه‌ی نهایی‌شده ندارد"
          : "ابتدا فرد را انتخاب کنید"
      }
      hint="پیش‌شرط صدور: دروازه‌ی قبول، توصیه‌ی «انتصاب» یا «مشروط» و سمت هدف هم‌گروه و هم‌سطح"
    />
  );
}

/** Create or edit a pending certificate (D-1006, D-1010). */
export function CertificateForm({
  item,
  people,
  families,
  sources,
  decisions,
}: {
  item?: CertificateDto;
  people: SelectOption[];
  families: SelectOption[];
  sources: SourceOption[];
  decisions: SelectOption[];
}) {
  return (
    <ResourceForm
      schema={certificateSchema}
      defaultValues={{
        personId: item?.person.id ?? "",
        familyId: item?.family.id ?? "",
        level: item ? String(item.level) : "",
        candidateId: item?.candidate?.id ?? "",
        decisionId: item?.decision?.id ?? "",
        overrideReason: item?.overrideReason ?? "",
        centerHeadName: item?.centerHeadName ?? "",
        centerHeadSignedAt: item?.centerHeadSignedAt ?? "",
        committeeChairName: item?.committeeChairName ?? "",
        committeeChairSignedAt: item?.committeeChairSignedAt ?? "",
        note: item?.note ?? "",
      }}
      action={item ? { url: `${CERTS_API}/${item.id}`, method: "PUT" } : { url: CERTS_API, method: "POST" }}
      redirectTo={(res) => `${CERTS_HREF}/${res.item?.id ?? item?.id ?? ""}`}
      cancelHref={item ? `${CERTS_HREF}/${item.id}` : CERTS_HREF}
    >
      <FormGrid>
        <SelectField name="personId" label="دارنده" required options={people} />
        <SelectField name="familyId" label="گروه شغلی" required options={families} />
        <SelectField name="level" label="سطح مدیریتی" required options={CERT_LEVEL_OPTIONS} />
      </FormGrid>
      <SourceField sources={sources} />
      <TextareaField
        name="overrideReason"
        label="دلیل عبور از پیش‌شرط‌ها"
        rows={2}
        hint="فقط وقتی لازم است که پیش‌شرطی برآورده نشده باشد؛ روی گواهینامه می‌ماند"
      />
      <FormGrid>
        <TextField name="centerHeadName" label="رئیس مرکز (امضاکننده)" maxLength={150} />
        <DateField name="centerHeadSignedAt" label="تاریخ امضای رئیس مرکز" />
        <TextField name="committeeChairName" label="رئیس کمیته‌ی عالی گروه (امضاکننده)" maxLength={150} />
        <DateField name="committeeChairSignedAt" label="تاریخ امضای رئیس کمیته" />
      </FormGrid>
      <SelectField
        name="decisionId"
        label="مصوبه"
        options={decisions}
        placeholder="هنگام صدور هم می‌توان انتخاب کرد"
      />
      <TextareaField name="note" label="توضیحات" rows={3} />
    </ResourceForm>
  );
}
