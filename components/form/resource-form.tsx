"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { FormProvider, useForm, type DefaultValues, type FieldValues, type Path } from "react-hook-form";
import type { ZodType } from "zod";
import { Button, LinkButton } from "@/components/ui/button";
import { scrollToFirstError } from "@/components/ui/form-field";
import { SaveIcon } from "@/components/ui/icons";
import { api, ApiError } from "@/lib/api-client";
import { notify } from "@/lib/notify";

type ApiResult = { message?: string; item?: { id: string }; redirectTo?: string };

type ResourceFormProps<TIn extends FieldValues, TOut> = {
  schema: ZodType<TOut, TIn>;
  defaultValues: DefaultValues<TIn>;
  /** API endpoint and method that receive the validated values. */
  action: { url: string; method: "POST" | "PUT" };
  /** Where to go after success. Receives the API response. */
  redirectTo?: string | ((res: ApiResult) => string);
  cancelHref?: string;
  submitLabel?: string;
  /** Full-width submit, no divider (auth screens). */
  compact?: boolean;
  children: ReactNode;
};

/**
 * Shared create/edit form: client zod validation, server field errors mapped back onto
 * fields, scroll to the first invalid field, loading/disabled submit, Persian toasts.
 */
export function ResourceForm<TIn extends FieldValues, TOut>({
  schema,
  defaultValues,
  action,
  redirectTo,
  cancelHref,
  submitLabel = "ذخیره",
  compact = false,
  children,
}: ResourceFormProps<TIn, TOut>) {
  const router = useRouter();
  const form = useForm<TIn, unknown, TOut>({
    resolver: zodResolver(schema),
    defaultValues,
    mode: "onTouched",
  });

  const onValid = async (values: TOut) => {
    try {
      const res = await api<ApiResult>(action.url, {
        method: action.method,
        body: values,
      });
      notify.success(res.message);
      const target = typeof redirectTo === "function" ? redirectTo(res) : redirectTo;
      if (target) router.push(target);
      router.refresh();
    } catch (e) {
      if (e instanceof ApiError && e.fieldErrors) {
        for (const [name, message] of Object.entries(e.fieldErrors)) {
          form.setError(name as Path<TIn>, { type: "server", message });
        }
        scrollToFirstError();
      }
      notify.error(e);
    }
  };

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(onValid, () => scrollToFirstError())}
        className="flex flex-col gap-6"
      >
        {children}
        <div className={compact ? "flex flex-col" : "flex flex-wrap gap-2 border-t border-border pt-4"}>
          <Button
            type="submit"
            loading={form.formState.isSubmitting}
            icon={compact ? undefined : <SaveIcon />}
            size={compact ? "lg" : "md"}
          >
            {submitLabel}
          </Button>
          {cancelHref && (
            <LinkButton href={cancelHref} variant="outline">
              انصراف
            </LinkButton>
          )}
        </div>
      </form>
    </FormProvider>
  );
}
