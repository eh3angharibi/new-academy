"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { confirmDialog } from "@/components/ui/confirm-dialog";
import { CheckIcon, ClockIcon, HistoryIcon } from "@/components/ui/icons";
import { Badge } from "@/components/ui/layout";
import { apiPost } from "@/lib/api-client";
import { notify } from "@/lib/notify";
import {
  CONTENT_ACTIONS,
  CONTENT_API,
  contentStatusOf,
  type ContentAction,
  type ContentStatus,
} from "../kinds";

const STATUS_ICONS = { draft: ClockIcon, published: CheckIcon, archived: HistoryIcon } as const;

/** Status with text and an icon, never colour alone. */
export function ContentStatusBadge({ status }: { status: ContentStatus }) {
  const s = contentStatusOf(status);
  const Icon = STATUS_ICONS[status];
  return (
    <Badge tone={s.tone}>
      <Icon className="size-3.5" aria-hidden />
      {s.label}
    </Badge>
  );
}

const CONFIRM: Record<ContentAction, string> = {
  publish: "محتوا برای مخاطبانش در پنل شخصی دیده می‌شود.",
  unpublish: "محتوا به پیش‌نویس برمی‌گردد و دسترسی کاربران به آن و فایلش فوراً بسته می‌شود.",
  archive: "محتوا از فهرست کاربران خارج و دانلود آن قطع می‌شود؛ سوابق و آمار می‌ماند.",
  restore: "محتوا به پیش‌نویس برمی‌گردد و تا انتشار دوباره دیده نمی‌شود.",
};

/** Buttons for the status changes allowed from `status`. */
export function ContentStatusActions({ id, status }: { id: string; status: ContentStatus }) {
  const router = useRouter();
  const [busy, setBusy] = useState<ContentAction | null>(null);
  const actions = (Object.keys(CONTENT_ACTIONS) as ContentAction[]).filter((a) =>
    (CONTENT_ACTIONS[a].from as readonly string[]).includes(status),
  );
  return (
    <>
      {actions.map((a) => (
        <Button
          key={a}
          variant={a === "publish" ? "primary" : "outline"}
          loading={busy === a}
          onClick={async () => {
            const ok = await confirmDialog({
              title: CONTENT_ACTIONS[a].label,
              message: CONFIRM[a],
              confirmText: CONTENT_ACTIONS[a].label,
            });
            if (!ok) return;
            setBusy(a);
            try {
              notify.success(
                (await apiPost<{ message: string }>(`${CONTENT_API}/${id}/status`, { action: a })).message,
              );
              router.refresh();
            } catch (e) {
              notify.error(e);
            } finally {
              setBusy(null);
            }
          }}
        >
          {CONTENT_ACTIONS[a].label}
        </Button>
      ))}
    </>
  );
}
