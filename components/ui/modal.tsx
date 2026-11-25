"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { CloseIcon } from "./icons";

const sizes = { md: "w-[min(94vw,32rem)]", lg: "w-[min(94vw,48rem)]" } as const;

/**
 * Native `<dialog>` popup: Esc, backdrop click and the close button all call `onClose`.
 * Content scrolls inside; header and footer stay put.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  footer,
  size = "lg",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  size?: keyof typeof sizes;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={cn(
        "m-auto max-h-[90vh] rounded-xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/40",
        sizes[size],
      )}
    >
      {open && (
        <div className="flex max-h-[90vh] flex-col">
          <header className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
            <div className="flex min-w-0 flex-col gap-0.5">
              <h2 id="modal-title" className="truncate text-base font-bold">
                {title}
              </h2>
              {description && <p className="text-xs text-muted-foreground">{description}</p>}
            </div>
            <Button variant="ghost" size="icon" aria-label="بستن" onClick={onClose}>
              <CloseIcon />
            </Button>
          </header>
          <div className="overflow-y-auto px-5 py-4">{children}</div>
          {footer && (
            <footer className="flex flex-wrap justify-end gap-2 border-t border-border px-5 py-3">
              {footer}
            </footer>
          )}
        </div>
      )}
    </dialog>
  );
}
