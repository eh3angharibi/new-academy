"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckboxField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { Button } from "@/components/ui/button";
import { confirmDialog } from "@/components/ui/confirm-dialog";
import { Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { api } from "@/lib/api-client";
import { toPersianDigits } from "@/lib/normalize";
import { notify } from "@/lib/notify";
import { BODY_MAX, MESSAGE_STATUS_OPTIONS, SUBJECT_MAX } from "../kinds";
import { newMessageSchema, postSchema } from "../schema";

/** New thread from the personal panel; opens the thread after sending. */
export function NewMessageForm({ action, threadHref }: { action: string; threadHref: string }) {
  return (
    <ResourceForm
      schema={newMessageSchema}
      defaultValues={{ subject: "", body: "" }}
      action={{ url: action, method: "POST" }}
      redirectTo={(res) => (res.item ? `${threadHref}/${res.item.id}` : threadHref)}
      submitLabel="ارسال پیام"
    >
      <TextField name="subject" label="موضوع" required maxLength={SUBJECT_MAX} />
      <TextareaField
        name="body"
        label="متن پیام"
        required
        rows={6}
        hint={`حداکثر ${toPersianDigits(BODY_MAX)} نویسه`}
      />
    </ResourceForm>
  );
}

/**
 * A follow-up (author) or a reply (centre) on a thread. The page passes `key={posts}` so the form
 * starts empty again after the refresh that shows the new post.
 */
export function PostForm({
  action,
  submitLabel,
  closeLabel,
}: {
  action: string;
  submitLabel: string;
  closeLabel: string;
}) {
  return (
    <ResourceForm
      schema={postSchema}
      defaultValues={{ body: "", close: false }}
      action={{ url: action, method: "POST" }}
      submitLabel={submitLabel}
    >
      <TextareaField name="body" label="متن" required rows={5} />
      <CheckboxField name="close" label={closeLabel} />
    </ResourceForm>
  );
}

/** «بستن پیام» of the author (no new text). */
export function CloseMessageButton({ action }: { action: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const close = async () => {
    if (
      !(await confirmDialog({
        title: "بستن پیام",
        message: "پس از بستن، امکان افزودن توضیح به این پیام نیست. ادامه می‌دهید؟",
        confirmText: "بستن",
      }))
    )
      return;
    setBusy(true);
    try {
      notify.success((await api<{ message: string }>(action, { method: "POST" })).message);
      router.refresh();
    } catch (e) {
      notify.error(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button variant="outline" onClick={close} loading={busy}>
      بستن پیام
    </Button>
  );
}

/** Status of a thread in the inbox. */
export function StatusControl({ action, status }: { action: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const change = async (value: string) => {
    if (!value || value === status) return;
    setBusy(true);
    try {
      notify.success(
        (await api<{ message: string }>(action, { method: "PATCH", body: { status: value } })).message,
      );
      router.refresh();
    } catch (e) {
      notify.error(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex items-center gap-2">
      <Label htmlFor="message-status">وضعیت</Label>
      <div className="w-48">
        <Select
          id="message-status"
          options={MESSAGE_STATUS_OPTIONS}
          value={status}
          onChange={(v) => change(v ?? "")}
          disabled={busy}
        />
      </div>
    </div>
  );
}
