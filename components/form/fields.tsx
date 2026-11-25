"use client";

import { useState, type ComponentProps } from "react";
import { Controller, useFormContext, type FieldValues, type Path } from "react-hook-form";
import { FileDrop, type FileDropProps } from "@/components/ui/file-drop";
import { FormField } from "@/components/ui/form-field";
import { Checkbox, Input, Textarea } from "@/components/ui/input";
import { PersianDatePicker } from "@/components/ui/persian-date-picker";
import { Select, type SelectOption } from "@/components/ui/select";
import type { UploadDto } from "@/lib/file-types";

type Common = { name: string; label: string; required?: boolean; hint?: string; className?: string };

/** Error message of a (possibly nested, dot-separated) field, or of an array's root. */
export function useFieldError(name: string): string | undefined {
  const {
    formState: { errors },
  } = useFormContext();
  let cur: unknown = errors;
  for (const part of name.split(".")) cur = (cur as Record<string, unknown> | undefined)?.[part];
  return (cur as { message?: string } | undefined)?.message;
}

export function TextField({
  name,
  label,
  required,
  hint,
  className,
  ...input
}: Common & Omit<ComponentProps<"input">, "name">) {
  const { register } = useFormContext();
  const error = useFieldError(name);
  return (
    <FormField name={name} label={label} required={required} error={error} hint={hint} className={className}>
      {(a11y) => <Input {...a11y} {...input} {...register(name)} />}
    </FormField>
  );
}

/** Numbers are typed as text (Persian digits and «٫» allowed); zod parses them. */
export function NumberField(props: Common & { placeholder?: string }) {
  return <TextField {...props} inputMode="decimal" dir="ltr" className={props.className} />;
}

export function PasswordField(props: Common & { autoComplete?: string }) {
  return (
    <TextField {...props} type="password" dir="ltr" autoComplete={props.autoComplete ?? "new-password"} />
  );
}

export function TextareaField({
  name,
  label,
  required,
  hint,
  className,
  rows,
  dir,
  placeholder,
}: Common & { rows?: number; dir?: "ltr" | "rtl"; placeholder?: string }) {
  const { register } = useFormContext();
  const error = useFieldError(name);
  return (
    <FormField name={name} label={label} required={required} error={error} hint={hint} className={className}>
      {(a11y) => <Textarea {...a11y} rows={rows} dir={dir} placeholder={placeholder} {...register(name)} />}
    </FormField>
  );
}

export function SelectField<T extends FieldValues>({
  name,
  label,
  required,
  hint,
  className,
  options,
  multiple,
  placeholder,
  disabled,
}: Common & {
  options: readonly SelectOption[];
  multiple?: boolean;
  placeholder?: string;
  disabled?: boolean;
}) {
  const { control } = useFormContext<T>();
  const error = useFieldError(name);
  return (
    <FormField name={name} label={label} required={required} error={error} hint={hint} className={className}>
      {(a11y) => (
        <Controller
          control={control}
          name={name as Path<T>}
          render={({ field }) =>
            multiple ? (
              <Select
                {...a11y}
                multiple
                options={options}
                placeholder={placeholder}
                disabled={disabled}
                value={(field.value as string[] | undefined) ?? []}
                onChange={field.onChange}
              />
            ) : (
              <Select
                {...a11y}
                options={options}
                placeholder={placeholder}
                disabled={disabled}
                clearable={!required}
                value={(field.value as string | null | undefined) ?? null}
                onChange={field.onChange}
              />
            )
          }
        />
      )}
    </FormField>
  );
}

export function DateField({ name, label, required, hint, className }: Common) {
  const { control } = useFormContext();
  const error = useFieldError(name);
  return (
    <FormField name={name} label={label} required={required} error={error} hint={hint} className={className}>
      {(a11y) => (
        <Controller
          control={control}
          name={name}
          render={({ field }) => (
            <PersianDatePicker
              {...a11y}
              value={field.value ? String(field.value).slice(0, 10) : null}
              onChange={field.onChange}
            />
          )}
        />
      )}
    </FormField>
  );
}

export function CheckboxField({ name, label, hint }: Common) {
  const { register } = useFormContext();
  return (
    <div className="flex flex-col gap-1">
      <Checkbox label={label} {...register(name)} />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/**
 * Single-file upload; the form value is the upload id (`photoId`), the file itself is uploaded
 * as soon as it is picked. `initial` is the record's saved file.
 */
export function FileField({
  name,
  label,
  required,
  hint,
  className,
  initial,
  ...drop
}: Common & Omit<FileDropProps, "value" | "onChange" | "id"> & { initial: UploadDto | null }) {
  const { control } = useFormContext();
  const error = useFieldError(name);
  const [file, setFile] = useState(initial);
  return (
    <FormField name={name} label={label} required={required} error={error} hint={hint} className={className}>
      {(a11y) => (
        <Controller
          control={control}
          name={name}
          render={({ field }) => (
            <FileDrop
              {...drop}
              {...a11y}
              value={file}
              savedHref={file?.id === initial?.id ? drop.savedHref : null}
              onChange={(v) => {
                setFile(v);
                field.onChange(v?.id ?? null);
              }}
            />
          )}
        />
      )}
    </FormField>
  );
}
