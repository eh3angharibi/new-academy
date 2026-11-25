"use client";

import { useWatch } from "react-hook-form";
import { DateField, SelectField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import { DECISION_BODIES, DECISIONS_API, DECISIONS_HREF } from "../kinds";
import { decisionSchema, type DecisionDto, type DecisionInput } from "../schema";

const BODY_OPTIONS = DECISION_BODIES.map((b) => ({ value: b.value, label: b.label }));

/** Only a committee decision names a job family. */
function FamilyField({ families }: { families: SelectOption[] }) {
  const body = useWatch<DecisionInput, "body">({ name: "body" });
  if (body !== "committee") return null;
  return <SelectField name="familyId" label="گروه شغلی کمیته" required options={families} />;
}

/** Create (no `item`) or edit (`item`) one governance decision. */
export function DecisionForm({ item, families }: { item?: DecisionDto; families: SelectOption[] }) {
  return (
    <ResourceForm
      schema={decisionSchema}
      defaultValues={{
        body: item?.body ?? "committee",
        familyId: item?.family?.id ?? "",
        number: item?.number ?? "",
        decidedAt: item?.decidedAt ?? "",
        subject: item?.subject ?? "",
        description: item?.description ?? "",
      }}
      action={
        item ? { url: `${DECISIONS_API}/${item.id}`, method: "PUT" } : { url: DECISIONS_API, method: "POST" }
      }
      redirectTo={DECISIONS_HREF}
      cancelHref={DECISIONS_HREF}
    >
      <FormGrid>
        <SelectField name="body" label="مرجع" required options={BODY_OPTIONS} />
        <FamilyField families={families} />
        <TextField name="number" label="شماره‌ی مصوبه / نامه" required maxLength={60} />
        <DateField name="decidedAt" label="تاریخ" required />
      </FormGrid>
      <TextField name="subject" label="موضوع" required maxLength={300} />
      <TextareaField name="description" label="متن یا خلاصه‌ی مصوبه" rows={5} />
    </ResourceForm>
  );
}
