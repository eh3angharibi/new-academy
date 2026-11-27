"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select, type SelectOption } from "@/components/ui/select";
import { ApiError, apiPost } from "@/lib/api-client";
import { notify } from "@/lib/notify";
import { OTHER_ACTION_TYPES, PLAN_ITEMS_API, type PlanAction } from "../kinds";

export type DialogMode = PlanAction | "enroll" | "create";

const TITLES: Record<DialogMode, string> = {
  create: "ثبت پیشنهاد در برنامه‌ی توسعه‌ی فردی",
  approve: "تأیید پیشنهاد",
  reject: "رد پیشنهاد",
  cancel: "لغو آیتم برنامه‌ی توسعه",
  convert: "تبدیل به اقدام توسعه‌ای دیگر",
  complete: "انجام‌شده",
  enroll: "ثبت‌نام در اجرای دوره",
};

const HINTS: Partial<Record<DialogMode, string>> = {
  create: "پیشنهاد با وضعیت «پیشنهادی» در برنامه ثبت و در کارنامه‌ی فرد درج می‌شود؛ این هنوز ثبت‌نام نیست.",
  approve: "پس از تأیید می‌توانید فرد را در یکی از اجراهای همین دوره ثبت‌نام کنید.",
  enroll: "فرد با منبع «پیشنهاد بر اساس گپ شایستگی» ثبت‌نام می‌شود؛ آیتم با قبولی در دوره انجام‌شده می‌شود.",
};

/**
 * One confirmation popup for every IDP action: optional note, the target action type for
 * «تبدیل» and the run for «ثبت‌نام». `body` is merged into the request (create: the recommendation).
 */
export function PlanActionDialog({
  mode,
  itemId,
  body,
  runs = [],
  subject,
  onClose,
}: {
  mode: DialogMode | null;
  itemId?: string;
  body?: Record<string, string>;
  runs?: readonly SelectOption[];
  subject: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [choice, setChoice] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  function close() {
    setNote("");
    setChoice(null);
    setErrors({});
    onClose();
  }

  async function submit() {
    if (!mode) return;
    setBusy(true);
    try {
      const url =
        mode === "create"
          ? PLAN_ITEMS_API
          : mode === "enroll"
            ? `${PLAN_ITEMS_API}/${itemId}/enroll`
            : `${PLAN_ITEMS_API}/${itemId}/status`;
      const payload =
        mode === "create"
          ? { ...body, note }
          : mode === "enroll"
            ? { runId: choice }
            : { action: mode, note, ...(mode === "convert" ? { actionType: choice } : {}) };
      const res = await apiPost<{ message: string }>(url, payload);
      notify.success(res.message);
      close();
      router.refresh();
    } catch (e) {
      if (e instanceof ApiError && e.fieldErrors) setErrors(e.fieldErrors);
      notify.error(e);
    } finally {
      setBusy(false);
    }
  }

  const danger = mode === "reject" || mode === "cancel";
  return (
    <Modal
      open={mode !== null}
      onClose={close}
      size="md"
      title={mode ? TITLES[mode] : ""}
      description={subject}
      footer={
        <>
          <Button variant="outline" onClick={close}>
            انصراف
          </Button>
          <Button variant={danger ? "danger" : "primary"} loading={busy} onClick={submit}>
            {mode ? TITLES[mode] : ""}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {mode && HINTS[mode] && <p className="text-sm text-muted-foreground">{HINTS[mode]}</p>}
        {mode === "convert" && (
          <FormField name="actionType" label="نوع اقدام" required error={errors.actionType}>
            {(a) => (
              <Select
                {...a}
                options={OTHER_ACTION_TYPES.map((o) => ({ value: o.value, label: o.label }))}
                value={choice}
                onChange={setChoice}
              />
            )}
          </FormField>
        )}
        {mode === "enroll" &&
          (runs.length ? (
            <FormField name="runId" label="اجرای دوره" required error={errors.runId}>
              {(a) => <Select {...a} options={runs} value={choice} onChange={setChoice} />}
            </FormField>
          ) : (
            <p className="text-sm text-warning">
              این دوره اجرای باز (برنامه‌ریزی، ثبت‌نام یا در حال اجرا) ندارد؛ ابتدا اجرایی برایش بسازید.
            </p>
          ))}
        {mode !== "enroll" && (
          <FormField
            name="note"
            label={mode === "reject" ? "دلیل رد" : "یادداشت"}
            required={mode === "reject"}
            error={errors.note}
          >
            {(a) => <Textarea {...a} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />}
          </FormField>
        )}
      </div>
    </Modal>
  );
}
