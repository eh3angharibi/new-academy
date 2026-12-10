"use client";

import { Controller, useFormContext } from "react-hook-form";
import { TextareaField, useFieldError } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { StarIcon } from "@/components/ui/icons";
import { toPersianDigits } from "@/lib/normalize";
import { cn } from "@/lib/utils";
import {
  answerLabels,
  feedbackSchema,
  MY_FEEDBACK_API,
  processQuestions,
  questionKeys,
  type FeedbackInput,
  type MyFeedbackDto,
} from "../schema";

const LABELS = ["خیلی ضعیف", "ضعیف", "متوسط", "خوب", "عالی"];

function StarChoices({
  name,
  value,
  labels,
  onChange,
  onBlur,
}: {
  name: string;
  value: number;
  labels: readonly string[];
  onChange: (score: number) => void;
  onBlur: () => void;
}) {
  return (
    <div className="inline-flex items-center">
      {labels.map((label, i) => {
        const score = i + 1;
        return (
          <label key={score} className="cursor-pointer" title={label}>
            <input
              type="radio"
              name={name}
              value={score}
              checked={value === score}
              onChange={() => onChange(score)}
              onBlur={onBlur}
              className="peer sr-only"
            />
            <span className="flex size-10 items-center justify-center rounded-lg hover:bg-warning/10 peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
              <StarIcon
                aria-hidden
                className={cn(
                  "size-7",
                  score <= value ? "fill-warning text-warning" : "text-muted-foreground",
                )}
              />
            </span>
            <span className="sr-only">
              {toPersianDigits(score)} ستاره — {label}
            </span>
          </label>
        );
      })}
    </div>
  );
}

function StarsField() {
  const { control } = useFormContext<FeedbackInput>();
  const error = useFieldError("rating");
  return (
    <Controller
      control={control}
      name="rating"
      render={({ field }) => {
        const value = Number(field.value) || 0;
        return (
          <fieldset
            data-field="rating"
            data-invalid={!!error || undefined}
            className="rounded-xl bg-surface-muted px-3 pb-3 text-center"
          >
            <legend className="float-start mb-1 w-full pt-4 text-base font-bold">
              امتیاز شما به سامانه
              <span className="ms-1 text-danger" aria-hidden>
                *
              </span>
            </legend>
            <div
              role="radiogroup"
              aria-label="امتیاز از ۱ تا ۵"
              className="clear-both flex items-center justify-center gap-1"
            >
              <StarChoices
                name={field.name}
                value={value}
                labels={LABELS}
                onChange={field.onChange}
                onBlur={field.onBlur}
              />
            </div>
            <span className="text-sm text-muted-foreground">
              {value ? `${toPersianDigits(value)} از ۵ — ${LABELS[value - 1]}` : "انتخاب نشده"}
            </span>
            {error && <p className="text-xs text-danger">{error}</p>}
          </fieldset>
        );
      }}
    />
  );
}

function ProcessQuestions() {
  const { control } = useFormContext<FeedbackInput>();
  return (
    <fieldset className="space-y-4">
      <legend className="font-medium">تجربه‌ی شما از خدمات مرکز</legend>
      <p className="text-sm text-muted-foreground">فقط به خدماتی که تجربه کرده‌اید از ۱ تا ۵ ستاره بدهید.</p>
      <Controller
        control={control}
        name="answers"
        render={({ field }) => (
          <div className="grid gap-x-6 gap-y-4 md:grid-cols-2">
            {questionKeys.map((key) => (
              <fieldset key={key} className="min-w-0 border-b border-border pb-3">
                <legend className="mb-2 text-sm font-medium">{processQuestions[key]}</legend>
                <div className="flex flex-wrap gap-1">
                  <StarChoices
                    name={key}
                    value={Number(field.value?.[key]) || 0}
                    labels={Object.values(answerLabels)}
                    onChange={(score) => field.onChange({ ...field.value, [key]: String(score) })}
                    onBlur={field.onBlur}
                  />
                  {field.value?.[key] && (
                    <button
                      type="button"
                      aria-label={`پاک کردن پاسخ به «${processQuestions[key]}»`}
                      className="px-1 text-xs text-muted-foreground underline"
                      onClick={() => {
                        const answers = { ...field.value };
                        delete answers[key];
                        field.onChange(answers);
                      }}
                    >
                      پاک کردن
                    </button>
                  )}
                </div>
              </fieldset>
            ))}
          </div>
        )}
      />
    </fieldset>
  );
}

/** «نظر درباره‌ی سامانه» — one opinion per account, which the person can change (D-1707). */
export function FeedbackForm({ current }: { current: MyFeedbackDto }) {
  return (
    <ResourceForm
      schema={feedbackSchema}
      defaultValues={{
        rating: current?.rating ?? "",
        comment: current?.comment ?? "",
        answers: current?.answers ?? {},
      }}
      action={{ url: MY_FEEDBACK_API, method: "PUT" }}
      submitLabel={current ? "به‌روزرسانی نظر" : "ثبت نظر"}
    >
      <StarsField />
      <ProcessQuestions />
      <TextareaField
        name="comment"
        label="توضیح (اختیاری)"
        rows={4}
        placeholder="چه چیزی خوب بود؟ چه چیزی را بهتر کنیم؟"
      />
    </ResourceForm>
  );
}
