"use client";

import { useEffect, type ReactNode } from "react";
import { useFieldArray, useFormContext, type FieldValues } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { AddIcon, DeleteIcon } from "@/components/ui/icons";
import { toPersianDigits } from "@/lib/normalize";
import { useFieldError } from "./fields";

/**
 * Repeating child rows inside a `ResourceForm` (scale levels, behavioural indicators, …).
 * `children(prefix, index)` renders one row's fields named `${prefix}.<field>`; `newRow` is the
 * value appended by «افزودن». Array-level errors (min/max) show under the heading.
 */
export function RowListField({
  name,
  label,
  hint,
  addLabel,
  newRow,
  minRows = 0,
  emptyText,
  children,
}: {
  name: string;
  label: string;
  hint?: string;
  addLabel: string;
  newRow: FieldValues;
  minRows?: number;
  emptyText?: string;
  children: (prefix: string, index: number) => ReactNode;
}) {
  const { control, watch, getFieldState, trigger } = useFormContext();
  const { fields, append, remove } = useFieldArray({ control, name });
  // Appending validates the array at once (form mode «onTouched»), so a new empty row shows
  // «الزامی» — and RHF would keep that error while the user types, until blur. The error then
  // vanished on the click of «ذخیره», shifting the layout so the click missed the button.
  // Re-validate a row field as soon as it changes while it shows an error.
  useEffect(() => {
    const sub = watch((_values, { name: changed }) => {
      if (changed?.startsWith(`${name}.`) && getFieldState(changed).error) void trigger(changed);
    });
    return () => sub.unsubscribe();
  }, [watch, getFieldState, trigger, name]);
  const ownError = useFieldError(name);
  const rootError = useFieldError(`${name}.root`);
  const error = ownError ?? rootError;
  return (
    <fieldset
      className="flex flex-col gap-3"
      aria-label={label}
      data-field={name}
      data-invalid={!!error || undefined}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium">{label}</span>
        <Button type="button" variant="outline" size="sm" icon={<AddIcon />} onClick={() => append(newRow)}>
          {addLabel}
        </Button>
      </div>
      {hint && <p className="-mt-2 text-xs text-muted-foreground">{hint}</p>}
      {error && (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      )}
      {fields.length === 0 && emptyText && (
        <p className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
          {emptyText}
        </p>
      )}
      <ol className="flex flex-col gap-2">
        {fields.map((f, i) => (
          <li key={f.id} className="flex items-start gap-2 rounded-lg border border-border p-3">
            <span className="mt-2 w-6 shrink-0 text-center text-xs tabular-nums text-muted-foreground">
              {toPersianDigits(i + 1)}
            </span>
            <div className="min-w-0 flex-1">{children(`${name}.${i}`, i)}</div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`حذف ردیف ${toPersianDigits(i + 1)}`}
              title="حذف ردیف"
              disabled={fields.length <= minRows}
              icon={<DeleteIcon className="text-danger" />}
              onClick={() => remove(i)}
            />
          </li>
        ))}
      </ol>
    </fieldset>
  );
}
