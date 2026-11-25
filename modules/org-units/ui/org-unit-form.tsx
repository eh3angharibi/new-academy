"use client";

import { useEffect } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { CheckboxField, NumberField, SelectField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import { ORG_UNITS_API, structureHref } from "@/modules/positions/paths";
import { childKinds, defaultChildKind, kindHasField, ORG_DOMAINS, ORG_OPERATING_MODELS } from "../kinds";
import { orgUnitSchema, type OrgUnitDto, type OrgUnitInput } from "../schema";

const fullPath = (u: OrgUnitDto) => [...u.path, u.name].join(" / ");

/** Kind options follow the chosen parent; an invalid kind falls back to the parent's natural child. */
function KindField({ units }: { units: OrgUnitDto[] }) {
  const { control, getValues, setValue } = useFormContext<OrgUnitInput>();
  const parentId = useWatch({ control, name: "parentId" });
  const parentKind = units.find((u) => u.id === parentId)?.kind ?? null;
  const kinds = childKinds(parentKind);
  useEffect(() => {
    const kind = getValues("kind");
    if (!kinds.some((k) => k.key === kind)) setValue("kind", defaultChildKind(parentKind));
  }, [kinds, parentKind, getValues, setValue]);
  return (
    <SelectField
      name="kind"
      label="نوع واحد"
      required
      options={kinds.map((k) => ({ value: k.key, label: k.label }))}
      hint={parentId ? undefined : "در ریشه‌ی درخت فقط هلدینگ یا شرکت/سازمان مجاز است"}
    />
  );
}

/** Holding attributes (industry, scope, model) or company attributes (industry, province). */
function KindAttributes({ provinces }: { provinces: SelectOption[] }) {
  const { control } = useFormContext<OrgUnitInput>();
  const kind = useWatch({ control, name: "kind" }) ?? "";
  const has = (f: Parameters<typeof kindHasField>[1]) => kindHasField(kind, f);
  if (!has("industry") && !has("province")) return null;
  return (
    <FormGrid cols={3}>
      {has("industry") && <TextField name="industry" label="صنعت" maxLength={100} placeholder="مثلاً انرژی" />}
      {has("domain") && <SelectField name="domain" label="حوزه‌ی فعالیت" options={ORG_DOMAINS} />}
      {has("operatingModel") && (
        <SelectField name="operatingModel" label="نوع" options={ORG_OPERATING_MODELS} />
      )}
      {has("province") && <SelectField name="provinceId" label="استان" options={provinces} />}
    </FormGrid>
  );
}

/**
 * Create (pass `parentId`) or edit (pass `item`) an organisation unit. `units` is the whole tree,
 * used for the parent pick-list; an edited unit cannot be moved under itself or its subtree.
 */
export function OrgUnitForm({
  units,
  provinces,
  item,
  parentId,
}: {
  units: OrgUnitDto[];
  provinces: SelectOption[];
  item?: OrgUnitDto;
  parentId?: string | null;
}) {
  const blocked = new Set<string>();
  if (item) {
    blocked.add(item.id);
    for (let grew = true; grew;) {
      grew = false;
      for (const u of units) {
        if (u.parentId && blocked.has(u.parentId) && !blocked.has(u.id)) {
          blocked.add(u.id);
          grew = true;
        }
      }
    }
  }
  const parents = units
    .filter((u) => !blocked.has(u.id))
    .map((u) => ({ value: u.id, label: fullPath(u) }))
    .sort((a, b) => a.label.localeCompare(b.label, "fa"));
  const parent = item?.parentId ?? parentId ?? null;

  return (
    <ResourceForm
      schema={orgUnitSchema}
      defaultValues={{
        parentId: parent ?? "",
        kind: item?.kind ?? defaultChildKind(units.find((u) => u.id === parent)?.kind ?? null),
        name: item?.name ?? "",
        shortName: item?.shortName ?? "",
        code: item?.code ?? "",
        industry: item?.industry ?? "",
        domain: item?.domain ?? "",
        operatingModel: item?.operatingModel ?? "",
        provinceId: item?.provinceId ?? "",
        sortOrder: String(item?.sortOrder ?? 0),
        isActive: item?.isActive ?? true,
      }}
      action={
        item ? { url: `${ORG_UNITS_API}/${item.id}`, method: "PUT" } : { url: ORG_UNITS_API, method: "POST" }
      }
      redirectTo={(res) => structureHref(item?.id ?? res.item?.id)}
      cancelHref={structureHref(item?.id ?? parentId)}
    >
      <FormGrid>
        <SelectField
          name="parentId"
          label="زیرمجموعه‌ی"
          options={parents}
          placeholder="ریشه‌ی درخت (بدون والد)"
          hint="برای جابه‌جایی واحد در درخت، والد آن را تغییر دهید"
        />
        <KindField units={units} />
      </FormGrid>
      <FormGrid cols={3}>
        <TextField name="name" label="نام" required maxLength={200} autoFocus />
        <TextField name="shortName" label="نام کوتاه" maxLength={100} />
        <TextField name="code" label="کد واحد" dir="ltr" maxLength={50} />
      </FormGrid>
      <KindAttributes provinces={provinces} />
      <FormGrid>
        <NumberField name="sortOrder" label="ترتیب نمایش" />
        <CheckboxField
          name="isActive"
          label="واحد فعال باشد"
          hint="واحد غیرفعال حذف نمی‌شود و سوابق آن باقی می‌ماند"
        />
      </FormGrid>
    </ResourceForm>
  );
}
