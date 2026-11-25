"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DeleteButton } from "@/components/resource/row-actions";
import { Button, LinkButton } from "@/components/ui/button";
import { confirmDialog } from "@/components/ui/confirm-dialog";
import { FormField } from "@/components/ui/form-field";
import { AddIcon, CheckIcon, EditIcon, HistoryIcon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PersianDatePicker } from "@/components/ui/persian-date-picker";
import { apiPost } from "@/lib/api-client";
import { notify } from "@/lib/notify";
import { MODELS_API, MODELS_HREF } from "../rules";
import type { CompetencyModelDto } from "../schema";

type Result = { message?: string; item: { id: string } };

/** Status buttons of a model page: draft → edit/approve/delete; approved → new version/archive. */
export function ModelActions({ m }: { m: CompetencyModelDto }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [approving, setApproving] = useState(false);
  const [approvedAt, setApprovedAt] = useState<string | null>(null);
  const [approvalRef, setApprovalRef] = useState("");

  async function run(action: "approve" | "archive" | "new_version", body: object = {}) {
    setBusy(action);
    try {
      const res = await apiPost<Result>(`${MODELS_API}/${m.id}/status`, { action, ...body });
      notify.success(res.message);
      setApproving(false);
      if (res.item.id !== m.id) router.push(`${MODELS_HREF}/${res.item.id}/edit`);
      router.refresh();
    } catch (e) {
      notify.error(e);
    } finally {
      setBusy(null);
    }
  }

  const what = `مدل «${m.name}»`;
  return (
    <>
      {m.status === "draft" && (
        <>
          <LinkButton href={`${MODELS_HREF}/${m.id}/edit`} variant="outline" icon={<EditIcon />}>
            ویرایش
          </LinkButton>
          <Button icon={<CheckIcon />} onClick={() => setApproving(true)}>
            تأیید مدل
          </Button>
          <DeleteButton
            url={`${MODELS_API}/${m.id}`}
            what={`پیش‌نویس ${what}`}
            redirectTo={MODELS_HREF}
            size="md"
          />
        </>
      )}
      {m.status !== "draft" && (
        <Button
          variant="outline"
          icon={<AddIcon />}
          loading={busy === "new_version"}
          onClick={() => run("new_version")}
        >
          نسخه‌ی جدید
        </Button>
      )}
      {m.status === "approved" && (
        <Button
          variant="outline"
          icon={<HistoryIcon />}
          loading={busy === "archive"}
          onClick={async () => {
            const okay = await confirmDialog({
              title: "بایگانی",
              message: `${what} بایگانی شود؟ از این پس برای ارزیابی‌های جدید استفاده نمی‌شود؛ نتایج گذشته تغییری نمی‌کنند.`,
              confirmText: "بایگانی",
            });
            if (okay) await run("archive");
          }}
        >
          بایگانی
        </Button>
      )}
      <Modal
        open={approving}
        onClose={() => setApproving(false)}
        title={`تأیید ${what}`}
        description="پس از تأیید، مدل قفل می‌شود و تغییر بعدی با «نسخه‌ی جدید» انجام می‌شود. نسخه‌ی تأییدشده‌ی قبلی همین مدل بایگانی می‌شود."
        footer={
          <>
            <Button
              icon={<CheckIcon />}
              loading={busy === "approve"}
              onClick={() => run("approve", { approvedAt, approvalRef })}
            >
              تأیید
            </Button>
            <Button variant="outline" onClick={() => setApproving(false)}>
              انصراف
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <FormField name="approvedAt" label="تاریخ تأیید" hint="خالی = امروز">
            {(a11y) => <PersianDatePicker {...a11y} value={approvedAt} onChange={setApprovedAt} />}
          </FormField>
          <FormField
            name="approvalRef"
            label="مرجع / شماره‌ی مصوبه"
            hint="مثلاً مصوبه‌ی کمیته‌ی عالی گروه مالی"
          >
            {(a11y) => (
              <Input
                {...a11y}
                value={approvalRef}
                maxLength={300}
                onChange={(e) => setApprovalRef(e.target.value)}
              />
            )}
          </FormField>
        </div>
      </Modal>
    </>
  );
}
