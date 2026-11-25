"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, LinkButton } from "@/components/ui/button";
import { confirmDelete } from "@/components/ui/confirm-dialog";
import { DeleteIcon, EditIcon, ViewIcon } from "@/components/ui/icons";
import { apiDelete } from "@/lib/api-client";
import { notify } from "@/lib/notify";

/** Deletes via the API after confirmation, then refreshes or navigates. */
export function DeleteButton({
  url,
  what,
  redirectTo,
  size = "icon",
}: {
  url: string;
  what: string;
  redirectTo?: string;
  size?: "icon" | "md";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant={size === "icon" ? "ghost" : "danger"}
      size={size}
      aria-label={`حذف ${what}`}
      title="حذف"
      loading={busy}
      icon={busy ? undefined : <DeleteIcon className={size === "icon" ? "text-danger" : undefined} />}
      onClick={async () => {
        if (!(await confirmDelete(what))) return;
        setBusy(true);
        try {
          const res = await apiDelete<{ message?: string }>(url);
          notify.success(res.message);
          if (redirectTo) router.push(redirectTo);
          router.refresh();
        } catch (e) {
          notify.error(e);
        } finally {
          setBusy(false);
        }
      }}
    >
      {size === "md" ? "حذف" : null}
    </Button>
  );
}

/** Standard view / edit / delete actions for a table row. */
export function RowActions({
  baseHref,
  apiUrl,
  id,
  what,
  canView = true,
  canEdit = true,
  canDelete = true,
}: {
  baseHref: string;
  apiUrl: string;
  id: string;
  what: string;
  /** False when the record has no show page (its details live in a popup or parent page). */
  canView?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
}) {
  return (
    <div className="flex items-center gap-0.5">
      {canView && (
        <LinkButton
          href={`${baseHref}/${id}`}
          variant="ghost"
          size="icon"
          aria-label={`نمایش ${what}`}
          title="نمایش"
        >
          <ViewIcon />
        </LinkButton>
      )}
      {canEdit && (
        <LinkButton
          href={`${baseHref}/${id}/edit`}
          variant="ghost"
          size="icon"
          aria-label={`ویرایش ${what}`}
          title="ویرایش"
        >
          <EditIcon />
        </LinkButton>
      )}
      {canDelete && <DeleteButton url={`${apiUrl}/${id}`} what={what} />}
    </div>
  );
}
