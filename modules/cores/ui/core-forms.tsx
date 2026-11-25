"use client";

import { CheckboxField, SelectField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import { CERT_LEVEL_OPTIONS } from "@/modules/certificates/kinds";
import { ALL_LEVELS_LABEL, CORES_API, CORES_HREF, MEMBERSHIPS_API, MEMBERSHIP_STATUSES } from "../kinds";
import { coreSchema, membershipSchema, type CoreDto, type MembershipDto } from "../schema";

/** Create or edit a core (D-1002, D-1013). */
export function CoreForm({ item, families }: { item?: CoreDto; families: SelectOption[] }) {
  return (
    <ResourceForm
      schema={coreSchema}
      defaultValues={{
        familyId: item?.family.id ?? "",
        level: item?.level ? String(item.level) : "",
        title: item?.title ?? "",
        secretary: item?.secretary ?? "",
        description: item?.description ?? "",
        isActive: item?.isActive ?? true,
      }}
      action={item ? { url: `${CORES_API}/${item.id}`, method: "PUT" } : { url: CORES_API, method: "POST" }}
      redirectTo={(res) => `${CORES_HREF}/${res.item?.id ?? item?.id ?? ""}`}
      cancelHref={item ? `${CORES_HREF}/${item.id}` : CORES_HREF}
    >
      <FormGrid>
        <SelectField name="familyId" label="گروه شغلی" required options={families} />
        <SelectField
          name="level"
          label="سطح"
          options={CERT_LEVEL_OPTIONS}
          placeholder={ALL_LEVELS_LABEL}
          hint="خالی یعنی همه‌ی دارندگان گواهینامه‌ی این گروه"
        />
        <TextField name="title" label="عنوان" maxLength={200} placeholder="خالی = «هسته‌ی تخصصی <گروه>»" />
        <TextField name="secretary" label="دبیر هسته" maxLength={150} />
      </FormGrid>
      <TextareaField name="description" label="شرح و مأموریت" rows={4} />
      <CheckboxField
        name="isActive"
        label="فعال"
        hint="هسته‌ی غیرفعال عضو تازه نمی‌گیرد و عضویت‌هایش هم با گواهینامه‌ها بسته نمی‌شوند"
      />
    </ResourceForm>
  );
}

const MANUAL_OPTIONS = MEMBERSHIP_STATUSES.filter((s) => s.value !== "ended").map((s) => ({
  value: s.value,
  label: s.label,
}));

/** Suspend or re-activate a membership. */
export function MembershipForm({ item }: { item: MembershipDto }) {
  const back = `${CORES_HREF}/${item.coreId}`;
  return (
    <ResourceForm
      schema={membershipSchema}
      defaultValues={{ status: item.status === "suspended" ? "suspended" : "active", note: item.note ?? "" }}
      action={{ url: `${MEMBERSHIPS_API}/${item.id}`, method: "PUT" }}
      redirectTo={back}
      cancelHref={back}
    >
      <SelectField name="status" label="وضعیت عضویت" required options={MANUAL_OPTIONS} />
      <TextareaField name="note" label="توضیحات (مثلاً علت تعلیق)" rows={3} />
    </ResourceForm>
  );
}
