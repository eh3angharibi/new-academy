"use client";

import { useState } from "react";
import { Button, LoadingButton } from "@/components/ui/button";
import { FormField, FormGrid } from "@/components/ui/form-field";
import { CheckIcon, LicenseIcon, LinkIcon, SaveIcon, SmsIcon } from "@/components/ui/icons";
import { Checkbox, Input } from "@/components/ui/input";
import { Badge, Card } from "@/components/ui/layout";
import { ApiError, apiPost, apiPut } from "@/lib/api-client";
import type { LoginSmsSettings } from "../service";

const url = "/api/admin/sms-settings";

export function SmsSettingsForm({
  active,
  hasKey,
  settings,
}: {
  active: boolean;
  hasKey: boolean;
  settings: LoginSmsSettings;
}) {
  const [saved, setSaved] = useState(settings);
  const [draft, setDraft] = useState(settings);
  const [busy, setBusy] = useState<"check" | "save" | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ message: string; ok: boolean }>();
  const dirty =
    saved.enabled !== draft.enabled ||
    saved.templateId !== draft.templateId ||
    saved.parameter !== draft.parameter;
  const enabled = active && saved.enabled && hasKey && !!saved.templateId;

  function change(update: Partial<LoginSmsSettings>) {
    setDraft({ ...draft, ...update });
    setErrors({});
    setResult(undefined);
  }

  async function submit(action: "check" | "save") {
    setBusy(action);
    setResult(undefined);
    setErrors({});
    try {
      if (action === "check") {
        const { message } = await apiPost<{ message: string }>(url, draft);
        setResult({ ok: true, message });
      } else {
        const response = await apiPut<{ message: string; settings: LoginSmsSettings }>(url, draft);
        setSaved(response.settings);
        setDraft(response.settings);
        setResult({ ok: true, message: response.message });
      }
    } catch (error) {
      if (error instanceof ApiError) setErrors(error.fieldErrors ?? {});
      setResult({ ok: false, message: error instanceof ApiError ? error.message : "عملیات انجام نشد." });
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card className="max-w-3xl">
      <div className="flex items-center gap-3">
        <span className="rounded-xl bg-primary/10 p-2.5 text-primary">
          <SmsIcon aria-hidden />
        </span>
        <h2 className="font-bold">
          درگاه <bdi>SMS.ir</bdi>
        </h2>
        <Badge className="ms-auto" tone={enabled ? "success" : "neutral"}>
          {enabled ? "فعال" : "غیرفعال"}
        </Badge>
      </div>
      <div className="my-5 flex items-center gap-2 rounded-lg bg-surface-muted p-3 text-sm">
        <LicenseIcon className="size-4 shrink-0" aria-hidden />
        {hasKey ? "کلید دسترسی روی سرور تنظیم شده است." : "کلید SMSIR_API_KEY را روی سرور تنظیم کنید."}
      </div>
      {!active ? (
        <p className="text-sm">
          برای فعال‌سازی این درگاه، <code dir="ltr">SMS_LOGIN_DRIVER=smsir</code> را روی سرور تنظیم کنید.
        </p>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit("save");
          }}
        >
          <fieldset disabled={!!busy} className="flex min-w-0 flex-col gap-5">
            <FormGrid>
              <FormField
                name="templateId"
                label="شناسه قالب"
                required
                error={errors.templateId}
                hint="شناسه قالب تأییدشده در بخش ارسال سریع"
              >
                {(props) => (
                  <Input
                    {...props}
                    dir="ltr"
                    inputMode="numeric"
                    value={draft.templateId}
                    onChange={(e) => change({ templateId: e.target.value })}
                  />
                )}
              </FormField>
              <FormField
                name="parameter"
                label="نام پارامتر کد"
                required
                error={errors.parameter}
                hint="برای ‎#CODE#‎ فقط CODE را وارد کنید."
              >
                {(props) => (
                  <Input
                    {...props}
                    dir="ltr"
                    spellCheck={false}
                    value={draft.parameter}
                    onChange={(e) => change({ parameter: e.target.value })}
                  />
                )}
              </FormField>
            </FormGrid>
            <div className="flex flex-col gap-1">
              <Checkbox
                label="ارسال کد ورود با پیامک"
                checked={draft.enabled}
                onChange={(e) => change({ enabled: e.target.checked })}
              />
              <p className="ps-6 text-xs text-muted-foreground">
                با غیرفعال کردن این گزینه، ورود با رمز عبور همچنان امکان‌پذیر است.
              </p>
            </div>
            <div className="flex flex-col gap-3 border-t border-border pt-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <LoadingButton
                  loading={busy === "save"}
                  icon={<SaveIcon />}
                  disabled={!dirty || (!hasKey && draft.enabled)}
                >
                  ذخیره تغییرات
                </LoadingButton>
                <Button
                  variant="outline"
                  loading={busy === "check"}
                  icon={<LinkIcon />}
                  disabled={!hasKey}
                  onClick={() => submit("check")}
                >
                  بررسی اتصال و قالب
                </Button>
                {dirty && (
                  <Button variant="ghost" onClick={() => change(saved)}>
                    انصراف
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                هنگام بررسی اتصال یا ذخیره تنظیمات، پیامکی ارسال نمی‌شود.
              </p>
              {result && (
                <p
                  role={result.ok ? "status" : "alert"}
                  className={
                    result.ok ? "flex items-center gap-2 text-sm text-primary" : "text-sm text-danger"
                  }
                >
                  {result.ok && <CheckIcon className="size-4 shrink-0" aria-hidden />}
                  {result.message}
                </p>
              )}
            </div>
          </fieldset>
        </form>
      )}
    </Card>
  );
}
