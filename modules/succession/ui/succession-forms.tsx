"use client";

import { DateField, SelectField, TextareaField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import {
  CANDIDATE_STATUSES,
  CANDIDATES_API,
  NEED_REASONS,
  NEED_STATUSES,
  NEEDS_API,
  SUCCESSION_HREF,
} from "../kinds";
import {
  addCandidateSchema,
  candidateSchema,
  needSchema,
  type NeedDto,
  type SuccessionCandidateDto,
} from "../schema";

const opts = (list: readonly { value: string; label: string }[]) =>
  list.map((o) => ({ value: o.value, label: o.label }));

/** Create or edit a managerial need on a target post (D-1016). */
export function NeedForm({
  item,
  posts,
  units,
  decisions,
}: {
  item?: NeedDto;
  posts: SelectOption[];
  units: SelectOption[];
  decisions: SelectOption[];
}) {
  return (
    <ResourceForm
      schema={needSchema}
      defaultValues={{
        workPostId: item?.post.id ?? "",
        reason: item?.reason ?? "vacancy",
        neededBy: item?.neededBy ?? "",
        requestingUnitId: item?.requestingUnit?.id ?? "",
        status: item?.status ?? "open",
        decisionId: item?.decision?.id ?? "",
        note: item?.note ?? "",
      }}
      action={item ? { url: `${NEEDS_API}/${item.id}`, method: "PUT" } : { url: NEEDS_API, method: "POST" }}
      redirectTo={(res) => `${SUCCESSION_HREF}/${res.item?.id ?? item?.id ?? ""}`}
      cancelHref={item ? `${SUCCESSION_HREF}/${item.id}` : SUCCESSION_HREF}
    >
      <SelectField
        name="workPostId"
        label="سمت هدف"
        required
        options={posts}
        hint="فقط پست‌هایی که در مشخصات شغل «سمت هدف» مدیریتی‌اند"
      />
      <FormGrid>
        <SelectField name="reason" label="علت نیاز" required options={opts(NEED_REASONS)} />
        <DateField name="neededBy" label="زمان نیاز" />
        <SelectField name="requestingUnitId" label="واحد درخواست‌کننده" options={units} />
        <SelectField name="status" label="وضعیت" required options={opts(NEED_STATUSES)} />
      </FormGrid>
      <SelectField name="decisionId" label="مصوبه‌ی تصمیم" options={decisions} />
      <TextareaField name="note" label="توضیحات" rows={3} />
    </ResourceForm>
  );
}

/** Add a person by hand (people without a matching certificate are marked «افزوده‌ی دستی»). */
export function AddCandidateForm({ needId, people }: { needId: string; people: SelectOption[] }) {
  const back = `${SUCCESSION_HREF}/${needId}`;
  return (
    <ResourceForm
      schema={addCandidateSchema}
      defaultValues={{ personId: "" }}
      action={{ url: `${NEEDS_API}/${needId}/candidates`, method: "POST" }}
      redirectTo={back}
      submitLabel="افزودن به فهرست بررسی"
    >
      <SelectField name="personId" label="فرد" required options={people} />
    </ResourceForm>
  );
}

/** Status, dates, note and the realising appointment of a shortlisted person (D-1017). */
export function CandidateForm({
  item,
  assignments,
}: {
  item: SuccessionCandidateDto;
  assignments: SelectOption[];
}) {
  const back = `${SUCCESSION_HREF}/${item.needId}`;
  return (
    <ResourceForm
      schema={candidateSchema}
      defaultValues={{
        status: item.status,
        introducedAt: item.introducedAt ?? "",
        decidedAt: item.decidedAt ?? "",
        assignmentId: item.assignment?.id ?? "",
        note: item.note ?? "",
      }}
      action={{ url: `${CANDIDATES_API}/${item.id}`, method: "PUT" }}
      redirectTo={back}
      cancelHref={back}
    >
      <FormGrid>
        <SelectField name="status" label="وضعیت" required options={opts(CANDIDATE_STATUSES)} />
        <DateField name="introducedAt" label="تاریخ معرفی" />
        <DateField name="decidedAt" label="تاریخ تصمیم" />
        <SelectField
          name="assignmentId"
          label="انتصاب انجام‌شده"
          options={assignments}
          placeholder={assignments.length ? "انتخاب انتصاب" : "هنوز انتصابی روی این سمت ثبت نشده"}
          hint="انتصاب را در «اتصال فرد و شغل» ثبت کنید؛ سامانه خودش منصوب نمی‌کند"
        />
      </FormGrid>
      <TextareaField name="note" label="توضیحات" rows={3} />
    </ResourceForm>
  );
}
