"use client";

import { useWatch } from "react-hook-form";
import { DateField, NumberField, SelectField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { RowListField } from "@/components/form/row-list";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import { parseNumber, toPersianDigits } from "@/lib/normalize";
import { AC_HREF, optionsOf } from "@/modules/assessment-centers/kinds";
import {
  COST_CATEGORIES,
  COST_KINDS,
  COST_STATUSES,
  COSTS_API,
  CURRENCIES,
  SHARE_METHODS,
  formatMoney,
} from "../kinds";
import { equalSplit } from "../rules";
import { costSchema, type CostDto, type CostInputForm } from "../schema";

/** Who bears a shared cost and, for the manual method, how much each pays; with a live preview. */
function Shares({ candidates }: { candidates: SelectOption[] }) {
  const [kind, method, amount, currency, rows] = useWatch<CostInputForm>({
    name: ["kind", "method", "amount", "currency", "shares"],
  }) as [string, string | null, unknown, string, { candidateId?: string; amount?: unknown }[] | undefined];
  if (kind !== "shared") return null;
  const total = parseNumber(String(amount ?? "")) ?? 0;
  const ids = (rows ?? []).map((r) => r.candidateId ?? "").filter(Boolean);
  const manualSum = (rows ?? []).reduce((n, r) => n + (parseNumber(String(r.amount ?? "")) ?? 0), 0);
  const split = equalSplit(total, ids);
  return (
    <>
      <SelectField name="method" label="روش تخصیص" required options={optionsOf(SHARE_METHODS)} />
      <RowListField
        name="shares"
        label="افرادی که این هزینه بینشان تقسیم می‌شود"
        hint={
          method === "manual"
            ? "مبلغ تأییدشده‌ی هر فرد را بنویسید؛ جمع باید برابر مبلغ هزینه باشد."
            : "مبلغ به‌طور مساوی بین همین افراد تقسیم می‌شود؛ باقیمانده‌ی تقسیم یک واحد یک واحد به ردیف‌های اول می‌رسد."
        }
        addLabel="فرد"
        newRow={{ candidateId: "", amount: "" }}
      >
        {(p, i) => (
          <FormGrid>
            <SelectField name={`${p}.candidateId`} label="شرکت‌کننده" required options={candidates} />
            {method === "manual" ? (
              <NumberField name={`${p}.amount`} label="سهم این فرد" required />
            ) : (
              <p className="self-end pb-2 text-sm text-muted-foreground">
                سهم: {formatMoney(split.get(ids[i] ?? "") ?? 0, currency || "IRR")}
              </p>
            )}
          </FormGrid>
        )}
      </RowListField>
      <p className={method === "manual" && manualSum !== total ? "text-sm text-danger" : "text-sm text-muted-foreground"}>
        {method === "manual"
          ? `جمع سهم‌ها ${formatMoney(manualSum, currency || "IRR")} از ${formatMoney(total, currency || "IRR")}`
          : `${toPersianDigits(ids.length)} نفر · هر نفر حدود ${formatMoney(ids.length ? Math.floor(total / ids.length) : 0, currency || "IRR")}`}
      </p>
    </>
  );
}

function DirectPerson({ candidates }: { candidates: SelectOption[] }) {
  const kind = useWatch<CostInputForm, "kind">({ name: "kind" });
  return kind === "direct" ? (
    <SelectField name="candidateId" label="شرکت‌کننده‌ای که هزینه مال اوست" required options={candidates} />
  ) : null;
}

function VoidReason() {
  const status = useWatch<CostInputForm, "status">({ name: "status" });
  return status === "void" ? <TextField name="voidReason" label="علت ابطال" required maxLength={1000} /> : null;
}

/** Record (no `item`) or edit a cost of a centre. */
export function CostForm({
  centerId,
  item,
  contracts,
  candidates,
  defaultShareIds,
}: {
  centerId: string;
  item?: CostDto;
  /** Contracts covering this centre. */
  contracts: SelectOption[];
  /** The centre's candidates. */
  candidates: SelectOption[];
  /** Pre-selected people of a new shared cost. */
  defaultShareIds: string[];
}) {
  const back = `${AC_HREF}/${centerId}#finance`;
  return (
    <ResourceForm
      schema={costSchema}
      defaultValues={{
        centerId,
        contractId: item?.contractId ?? (contracts.length === 1 ? contracts[0]!.value : ""),
        kind: item?.kind ?? "",
        category: item?.category ?? "",
        title: item?.title ?? "",
        amount: item ? String(item.amount) : "",
        currency: item?.currency ?? "IRR",
        incurredOn: item?.incurredOn ?? "",
        candidateId: item?.candidateId ?? "",
        method: item?.method ?? "equal",
        shares:
          item?.shares.map((s) => ({ candidateId: s.candidateId, amount: s.amount === null ? "" : String(s.amount) })) ??
          defaultShareIds.map((id) => ({ candidateId: id, amount: "" })),
        status: item?.status ?? "active",
        voidReason: item?.voidReason ?? "",
        note: item?.note ?? "",
      } as never}
      action={item ? { url: `${COSTS_API}/${item.id}`, method: "PUT" } : { url: COSTS_API, method: "POST" }}
      redirectTo={back}
      cancelHref={back}
    >
      <FormGrid>
        <SelectField name="kind" label="نوع هزینه" required options={optionsOf(COST_KINDS)} />
        <SelectField name="category" label="دسته" required options={optionsOf(COST_CATEGORIES)} />
        <TextField name="title" label="شرح هزینه" required maxLength={200} />
        <DateField name="incurredOn" label="تاریخ" />
        <NumberField name="amount" label="مبلغ" required hint="عدد صحیح" />
        <SelectField name="currency" label="واحد پول" required options={optionsOf(CURRENCIES)} />
        <SelectField
          name="contractId"
          label="زیر قرارداد"
          options={contracts}
          placeholder="بدون قرارداد"
          hint="فقط قراردادهایی که این کانون را پوشش می‌دهند"
        />
        <DirectPerson candidates={candidates} />
      </FormGrid>
      <Shares candidates={candidates} />
      {item && (
        <FormGrid>
          <SelectField
            name="status"
            label="وضعیت"
            required
            options={optionsOf(COST_STATUSES)}
            hint="هزینه حذف نمی‌شود؛ ابطال آن را از جمع‌ها بیرون می‌برد ولی در تاریخچه می‌ماند"
          />
          <VoidReason />
        </FormGrid>
      )}
      <TextareaField name="note" label="یادداشت" rows={2} />
    </ResourceForm>
  );
}
