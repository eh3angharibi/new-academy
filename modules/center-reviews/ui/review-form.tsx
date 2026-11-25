"use client";

import { useWatch } from "react-hook-form";
import { DateField, NumberField, SelectField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { RowListField } from "@/components/form/row-list";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import { toPersianDigits } from "@/lib/normalize";
import { AC_HREF, RESPONDENTS, REVIEWS_API, optionsOf } from "@/modules/assessment-centers/kinds";
import { reviewSchema, type CriterionDto, type ReviewDto, type ReviewInput } from "../schema";

/** The respondent picker that fits the chosen respondent type. */
function Respondent({ assessors, candidates }: { assessors: SelectOption[]; candidates: SelectOption[] }) {
  const type = useWatch<ReviewInput, "respondentType">({ name: "respondentType" });
  if (type === "assessor")
    return <SelectField name="assessorId" label="ارزیاب" required options={assessors} />;
  if (type === "candidate") {
    return <SelectField name="candidateId" label="شرکت‌کننده" required options={candidates} />;
  }
  if (type === "observer") {
    return <TextField name="respondentName" label="نام ناظر / ممیز" required maxLength={150} />;
  }
  return null;
}

/** One score input per criterion; criteria not meant for the chosen respondent type are hidden. */
function Scores({ criteria }: { criteria: CriterionDto[] }) {
  const type = useWatch<ReviewInput, "respondentType">({ name: "respondentType" });
  const shown = criteria
    .map((c, i) => ({ c, i }))
    .filter(({ c }) => !type || !c.respondents.length || c.respondents.includes(type));
  if (!shown.length) {
    return <p className="text-sm text-muted-foreground">برای این پاسخ‌دهنده معیاری تعریف نشده است.</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium">نمره‌ی معیارها</span>
      <div className="grid gap-3 sm:grid-cols-2">
        {shown.map(({ c, i }) => (
          <div key={c.id} className="rounded-lg border border-border p-3">
            <NumberField
              name={`scores.${i}.score`}
              label={`${c.title} (۰ تا ${toPersianDigits(c.maxScore)})`}
              hint={c.description ?? undefined}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Fill (no `item`) or edit a quality review of a centre. */
export function ReviewForm({
  centerId,
  item,
  criteria,
  assessors,
  candidates,
  tools,
  today,
}: {
  centerId: string;
  item?: ReviewDto;
  /** Active criteria plus those answered in `item`. */
  criteria: CriterionDto[];
  /** Team members of the centre. */
  assessors: SelectOption[];
  /** Candidates of the centre. */
  candidates: SelectOption[];
  /** Exercises' tools of the centre. */
  tools: SelectOption[];
  /** «YYYY-MM-DD» default date. */
  today: string;
}) {
  const back = `${AC_HREF}/${centerId}`;
  const score = (id: string) => item?.scores.find((s) => s.criterionId === id)?.score;
  return (
    <ResourceForm
      schema={reviewSchema}
      defaultValues={{
        centerId,
        respondentType: item?.respondentType ?? ("" as ReviewInput["respondentType"]),
        assessorId: item?.assessorId ?? "",
        candidateId: item?.candidateId ?? "",
        respondentName: item?.respondentName ?? "",
        reviewedAt: item?.reviewedAt ?? today,
        comment: item?.comment ?? "",
        scores: criteria.map((c) => ({
          criterionId: c.id,
          score: score(c.id) == null ? "" : String(score(c.id)),
        })),
        toolIssues:
          item?.toolIssues.map((t) => ({ toolId: t.toolId ?? "", description: t.description })) ?? [],
      }}
      action={
        item ? { url: `${REVIEWS_API}/${item.id}`, method: "PUT" } : { url: REVIEWS_API, method: "POST" }
      }
      redirectTo={back}
      cancelHref={back}
    >
      <FormGrid>
        <SelectField name="respondentType" label="پاسخ‌دهنده" required options={optionsOf(RESPONDENTS)} />
        <Respondent assessors={assessors} candidates={candidates} />
        <DateField name="reviewedAt" label="تاریخ" required />
      </FormGrid>
      <Scores criteria={criteria} />
      <RowListField
        name="toolIssues"
        label="نارسایی ابزارها"
        hint="اشکال‌های دیده‌شده در تمرین‌ها و ابزارها؛ برای بازنگری ابزار در بانک ابزار ثبت می‌شود"
        addLabel="نارسایی"
        newRow={{ toolId: "", description: "" }}
      >
        {(p) => (
          <FormGrid>
            <SelectField name={`${p}.toolId`} label="ابزار" options={tools} placeholder="کلی / نامشخص" />
            <TextField name={`${p}.description`} label="شرح نارسایی" required maxLength={1000} />
          </FormGrid>
        )}
      </RowListField>
      <TextareaField name="comment" label="نظر و پیشنهاد" rows={3} />
    </ResourceForm>
  );
}
