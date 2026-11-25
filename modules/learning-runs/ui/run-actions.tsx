"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DeleteButton } from "@/components/resource/row-actions";
import { Button, LinkButton } from "@/components/ui/button";
import { confirmDialog } from "@/components/ui/confirm-dialog";
import { CheckIcon, EditIcon, HistoryIcon } from "@/components/ui/icons";
import { apiDelete, apiPost } from "@/lib/api-client";
import { notify } from "@/lib/notify";
import { RUNS_API, RUNS_HREF } from "../kinds";
import type { RunDto } from "../schema";

/** Header buttons of a run page: edit / delete, «ثبت نتایج» and «بازگشایی نتایج». */
export function RunActions({ r }: { r: RunDto }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const finished = r.status === "finished";

  async function results(finish: boolean) {
    const okay = await confirmDialog({
      title: finish ? "ثبت نتایج" : "بازگشایی نتایج",
      message: finish
        ? "نمره‌ی هر نفر محاسبه و قبول/مردود ثبت می‌شود، ساعت آموزش به سوابق افراد اضافه می‌شود و اجرا فقط‌خواندنی می‌شود. ادامه می‌دهید؟"
        : "نتایج و ساعت‌های ثبت‌شده پاک و اجرا دوباره «در حال اجرا» می‌شود تا نمره‌ها اصلاح شوند. ادامه می‌دهید؟",
      confirmText: finish ? "ثبت نتایج" : "بازگشایی",
    });
    if (!okay) return;
    setBusy(true);
    try {
      const url = `${RUNS_API}/${r.id}/results`;
      const res = finish
        ? await apiPost<{ message: string }>(url)
        : await apiDelete<{ message: string }>(url);
      notify.success(res.message);
      router.refresh();
    } catch (e) {
      notify.error(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {!finished && (
        <LinkButton href={`${RUNS_HREF}/${r.id}/edit`} variant="outline" icon={<EditIcon />}>
          ویرایش
        </LinkButton>
      )}
      {!finished && r.status !== "cancelled" && r.counts.active > 0 && (
        <Button icon={<CheckIcon />} loading={busy} onClick={() => results(true)}>
          ثبت نتایج
        </Button>
      )}
      {finished && (
        <Button variant="outline" icon={<HistoryIcon />} loading={busy} onClick={() => results(false)}>
          بازگشایی نتایج
        </Button>
      )}
      {r.counts.enrolled === 0 && (
        <DeleteButton
          url={`${RUNS_API}/${r.id}`}
          what={`اجرای «${r.title}»`}
          redirectTo={RUNS_HREF}
          size="md"
        />
      )}
    </>
  );
}
