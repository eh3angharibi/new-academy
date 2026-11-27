"use client";

import { Controller, useFormContext } from "react-hook-form";
import { TextareaField, useFieldError } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { StarIcon } from "@/components/ui/icons";
import { toPersianDigits } from "@/lib/normalize";
import { cn } from "@/lib/utils";
import { feedbackSchema, MY_FEEDBACK_API, type FeedbackInput, type MyFeedbackDto } from "../schema";

const LABELS = ["خیلی ضعیف", "ضعیف", "متوسط", "خوب", "عالی"];

/** 1..5 stars as a radio group (keyboard: arrows inside the group). */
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
          <fieldset data-field="rating" data-invalid={!!error || undefined} className="flex flex-col gap-1.5">
            <legend className="mb-1 text-sm font-medium">
              امتیاز شما به سامانه
              <span className="ms-1 text-danger" aria-hidden>
                *
              </span>
            </legend>
            <div
              role="radiogroup"
              aria-label="امتیاز از ۱ تا ۵"
              className="flex flex-wrap items-center gap-1"
            >
              {LABELS.map((label, i) => {
                const n = i + 1;
                return (
                  <label key={n} className="cursor-pointer" title={label}>
                    <input
                      type="radio"
                      name={field.name}
                      value={n}
                      checked={value === n}
                      onChange={() => field.onChange(n)}
                      onBlur={field.onBlur}
                      className="peer sr-only"
                    />
                    <span className="flex size-10 items-center justify-center rounded-lg peer-focus-visible:ring-4 peer-focus-visible:ring-ring">
                      <StarIcon
                        aria-hidden
                        className={cn(
                          "size-7",
                          n <= value ? "fill-warning text-warning" : "text-muted-foreground",
                        )}
                      />
                    </span>
                    <span className="sr-only">
                      {toPersianDigits(n)} ستاره — {label}
                    </span>
                  </label>
                );
              })}
              <span className="ms-2 text-sm text-muted-foreground">
                {value ? `${toPersianDigits(value)} از ۵ — ${LABELS[value - 1]}` : "انتخاب نشده"}
              </span>
            </div>
            {error && <p className="text-xs text-danger">{error}</p>}
          </fieldset>
        );
      }}
    />
  );
}

/** «نظر درباره‌ی سامانه» — one opinion per account, which the person can change (D-1707). */
export function FeedbackForm({ current }: { current: MyFeedbackDto }) {
  return (
    <ResourceForm
      schema={feedbackSchema}
      defaultValues={{ rating: current?.rating ?? "", comment: current?.comment ?? "" }}
      action={{ url: MY_FEEDBACK_API, method: "PUT" }}
      submitLabel={current ? "به‌روزرسانی نظر" : "ثبت نظر"}
    >
      <StarsField />
      <TextareaField
        name="comment"
        label="توضیح (اختیاری)"
        rows={4}
        placeholder="چه چیزی خوب بود؟ چه چیزی را بهتر کنیم؟"
      />
    </ResourceForm>
  );
}
