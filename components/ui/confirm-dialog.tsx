"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "./button";
import { WarningIcon } from "./icons";

export type ConfirmOptions = {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
};

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };

let open: ((p: Pending) => void) | null = null;

/**
 * Imperative confirmation: `if (await confirmDialog({ message: "حذف شود؟", danger: true })) …`.
 * Requires <ConfirmHost/> (mounted by <Toaster/> in the root layout).
 */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    if (!open) return resolve(window.confirm(options.message));
    open({ ...options, resolve });
  });
}

/** Shortcut for the most common case. */
export const confirmDelete = (what = "این مورد") =>
  confirmDialog({
    title: "حذف",
    message: `آیا از حذف ${what} اطمینان دارید؟ این عملیات قابل بازگشت نیست.`,
    confirmText: "حذف",
    danger: true,
  });

export function ConfirmHost() {
  const [pending, setPending] = useState<Pending | null>(null);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    open = setPending;
    return () => {
      open = null;
    };
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (pending && !d.open) d.showModal();
    if (!pending && d.open) d.close();
  }, [pending]);

  const finish = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
  };

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        finish(false);
      }}
      className="m-auto w-[min(92vw,28rem)] rounded-xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/40"
      aria-labelledby="confirm-title"
    >
      {pending && (
        <div className="flex flex-col gap-4 p-6">
          <div className="flex items-start gap-3">
            {pending.danger && (
              <span className="rounded-full bg-danger/10 p-2 text-danger">
                <WarningIcon className="size-5" aria-hidden />
              </span>
            )}
            <div className="flex flex-col gap-1">
              <h2 id="confirm-title" className="text-base font-bold">
                {pending.title ?? "تأیید"}
              </h2>
              <p className="text-sm leading-7 text-muted-foreground">{pending.message}</p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => finish(false)}>
              {pending.cancelText ?? "انصراف"}
            </Button>
            <Button variant={pending.danger ? "danger" : "primary"} onClick={() => finish(true)} autoFocus>
              {pending.confirmText ?? "تأیید"}
            </Button>
          </div>
        </div>
      )}
    </dialog>
  );
}
