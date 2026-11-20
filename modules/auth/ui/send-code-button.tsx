"use client";

import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { apiPost } from "@/lib/api-client";
import { normalizeMobile, toPersianDigits } from "@/lib/normalize";
import { notify } from "@/lib/notify";
import type { OtpKindName } from "../schema";

/** Requests an OTP for the form's `mobile` field, with a 60-second resend countdown. */
export function SendCodeButton({ kind, onSent }: { kind: OtpKindName; onSent?: () => void }) {
  const { getValues, setError, setValue } = useFormContext<{ mobile: string; code: string }>();
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const send = async () => {
    const mobile = normalizeMobile(getValues("mobile"));
    if (!mobile) {
      setError("mobile", { message: "شماره موبایل باید به شکل ۰۹XXXXXXXXX باشد" });
      return;
    }
    setBusy(true);
    try {
      const res = await apiPost<{ message: string; devCode?: string }>("/api/auth/otp", { mobile, kind });
      notify.success(res.message);
      if (res.devCode) {
        // Development only (SMS_DRIVER=console): no SMS is sent, so the code is filled in.
        setValue("code", res.devCode);
        notify.info(`محیط توسعه: کد تأیید ${toPersianDigits(res.devCode)} است`);
      }
      setWait(60);
      onSent?.();
    } catch (e) {
      notify.error(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button variant="outline" onClick={send} loading={busy} disabled={wait > 0}>
      {wait > 0 ? `ارسال دوباره (${toPersianDigits(wait)})` : "ارسال کد تأیید"}
    </Button>
  );
}
