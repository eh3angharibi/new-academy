"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { confirmDialog } from "@/components/ui/confirm-dialog";
import { apiPost } from "@/lib/api-client";
import { notify } from "@/lib/notify";

/** POSTs to an action endpoint after an optional confirmation, then shows the message and refreshes. */
export function PostButton({
  url,
  label,
  icon,
  confirm,
}: {
  url: string;
  label: string;
  icon?: ReactNode;
  confirm?: { title: string; message: string };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="outline"
      size="sm"
      icon={icon}
      loading={busy}
      onClick={async () => {
        if (confirm && !(await confirmDialog({ ...confirm, confirmText: label }))) return;
        setBusy(true);
        try {
          const res = await apiPost<{ message: string }>(url);
          notify.success(res.message);
          router.refresh();
        } catch (e) {
          notify.error(e);
        } finally {
          setBusy(false);
        }
      }}
    >
      {label}
    </Button>
  );
}
