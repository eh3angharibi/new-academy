"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { DateField, FileField, NumberField, SelectField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { RowListField } from "@/components/form/row-list";
import { FormGrid } from "@/components/ui/form-field";
import { FileIcon } from "@/components/ui/icons";
import type { SelectOption } from "@/components/ui/select";
import type { UploadDto } from "@/lib/file-types";
import { parseNumber } from "@/lib/normalize";
import { optionsOf } from "@/modules/assessment-centers/kinds";
import {
  CONTRACT_STATUSES,
  CONTRACTS_API,
  CONTRACTS_HREF,
  CURRENCIES,
  contractFileHref,
  formatMoney,
} from "../kinds";
import { contractSchema, type ContractDto, type ContractInput } from "../schema";

const MIMES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

/** Total − the centres' shares, live while typing. */
function Unallocated() {
  const [total, centers, currency] = useWatch<ContractInput>({ name: ["totalAmount", "centers", "currency"] }) as [
    unknown,
    { amount?: unknown }[] | undefined,
    string,
  ];
  const t = parseNumber(String(total ?? "")) ?? 0;
  const shares = (centers ?? []).reduce((n, c) => n + (parseNumber(String(c.amount ?? "")) ?? 0), 0);
  const rest = t - shares;
  return (
    <p className={rest < 0 ? "text-sm text-danger" : "text-sm text-muted-foreground"}>
      جمع سهم کانون‌ها: {formatMoney(shares, currency || "IRR")} · تخصیص‌نیافته از قرارداد: {formatMoney(rest, currency || "IRR")}
    </p>
  );
}

/** One document row: the saved file of this row (if any) is found from its id. */
function FileRow({ prefix, contractId, files, maxBytes }: { prefix: string; contractId?: string; files: UploadDto[]; maxBytes: number }) {
  const { getValues } = useFormContext();
  const initial = files.find((f) => f.id === getValues(`${prefix}.uploadId`)) ?? null;
  return (
    <FileField
      name={`${prefix}.uploadId`}
      label="فایل"
      required
      initial={initial}
      title="فایل قرارداد، الحاقیه یا صورت‌حساب را اینجا بکشید یا انتخاب کنید"
      icon={<FileIcon />}
      tone="accent"
      uploadUrl={`${CONTRACTS_API}/uploads`}
      mimes={MIMES}
      maxBytes={maxBytes}
      savedHref={contractId && initial ? contractFileHref(contractId, initial.id) : null}
    />
  );
}

/** Create (no `item`) or edit a centre contract with its covered centres and documents. */
export function ContractForm({
  item,
  centers,
  maxBytes,
  presetCenterId,
}: {
  item?: ContractDto;
  centers: SelectOption[];
  maxBytes: number;
  /** New contract opened from a centre page. */
  presetCenterId?: string;
}) {
  return (
    <ResourceForm
      schema={contractSchema}
      defaultValues={{
        number: item?.number ?? "",
        title: item?.title ?? "",
        provider: item?.provider ?? "",
        startDate: item?.startDate ?? "",
        endDate: item?.endDate ?? "",
        totalAmount: item ? String(item.totalAmount) : "",
        currency: item?.currency ?? "IRR",
        status: item?.status ?? "draft",
        description: item?.description ?? "",
        centers:
          item?.centers.map((c) => ({ centerId: c.centerId, amount: String(c.amount), basis: c.basis ?? "" })) ??
          (presetCenterId ? [{ centerId: presetCenterId, amount: "", basis: "" }] : []),
        files: item?.files.map((f) => ({ uploadId: f.id })) ?? [],
      } as never}
      action={item ? { url: `${CONTRACTS_API}/${item.id}`, method: "PUT" } : { url: CONTRACTS_API, method: "POST" }}
      redirectTo={CONTRACTS_HREF}
      cancelHref={CONTRACTS_HREF}
    >
      <FormGrid>
        <TextField name="number" label="شماره‌ی قرارداد" required maxLength={60} />
        <TextField name="title" label="عنوان قرارداد" required maxLength={200} />
        <TextField name="provider" label="طرف قرارداد / ارائه‌دهنده‌ی خدمات" required maxLength={200} />
        <SelectField name="status" label="وضعیت" required options={optionsOf(CONTRACT_STATUSES)} />
        <DateField name="startDate" label="تاریخ شروع" />
        <DateField name="endDate" label="تاریخ پایان" />
        <NumberField name="totalAmount" label="مبلغ کل قرارداد" required hint="عدد صحیح، به واحد پول انتخاب‌شده" />
        <SelectField name="currency" label="واحد پول" required options={optionsOf(CURRENCIES)} />
      </FormGrid>
      <TextareaField name="description" label="شرح قرارداد" rows={3} />

      <RowListField
        name="centers"
        label="کانون‌های تحت پوشش و سهم هر کانون"
        hint="مبلغ قرارداد خودکار بین کانون‌ها پخش نمی‌شود؛ سهم هر کانون را صریح بنویسید. اگر قرارداد چند کانون دارد، مبنای سهم هر کانون لازم است."
        addLabel="کانون"
        newRow={{ centerId: "", amount: "", basis: "" }}
      >
        {(p) => (
          <FormGrid cols={3}>
            <SelectField name={`${p}.centerId`} label="کانون" required options={centers} />
            <NumberField name={`${p}.amount`} label="سهم این کانون از قرارداد" required />
            <TextField name={`${p}.basis`} label="مبنای سهم" maxLength={500} placeholder="مثلاً ۲۰ نفر از ۵۰ نفر قرارداد" />
          </FormGrid>
        )}
      </RowListField>
      <Unallocated />

      <RowListField name="files" label="فایل‌های قرارداد" addLabel="فایل" newRow={{ uploadId: "" }}>
        {(p) => <FileRow prefix={p} contractId={item?.id} files={item?.files ?? []} maxBytes={maxBytes} />}
      </RowListField>
    </ResourceForm>
  );
}
