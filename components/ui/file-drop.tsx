"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "@/lib/api-client";
import {
  acceptAttr,
  fileTypesLabel,
  formatFileSize,
  sniffMime,
  type FileMime,
  type UploadDto,
} from "@/lib/file-types";
import { notify } from "@/lib/notify";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { CloseIcon, DownloadIcon, FileIcon, SpinnerIcon, UploadIcon } from "./icons";

export type FileDropProps = {
  id?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  value: UploadDto | null;
  onChange: (value: UploadDto | null) => void;
  /** Multipart endpoint receiving `file` (+ `fields`) and answering `{ file: UploadDto }`. */
  uploadUrl: string;
  fields?: Record<string, string>;
  mimes: readonly FileMime[];
  maxBytes: number;
  /** «عکس را اینجا بکشید یا انتخاب کنید». */
  title: string;
  icon: ReactNode;
  tone?: "primary" | "accent";
  /** Show an image thumbnail of the chosen file. */
  image?: boolean;
  /** URL of the already-saved file (view / download); only used while `value` is that file. */
  savedHref?: string | null;
};

const tones = {
  primary: "bg-primary/10 text-primary ring-primary/20",
  accent: "bg-accent/10 text-accent ring-accent/20",
};

/** Drag-and-drop / click-to-pick single file upload with type and size checks before sending. */
export function FileDrop({
  id,
  value,
  onChange,
  uploadUrl,
  fields,
  mimes,
  maxBytes,
  title,
  icon,
  tone = "primary",
  image = false,
  savedHref,
  ...a11y
}: FileDropProps) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [localUrl, setLocalUrl] = useState<string | null>(null);

  useEffect(() => () => void (localUrl && URL.revokeObjectURL(localUrl)), [localUrl]);

  const pick = () => !busy && input.current?.click();

  async function upload(file: File) {
    if (file.size > maxBytes) return notify.error(`حجم فایل بیش از ${formatFileSize(maxBytes)} است`);
    const mime = sniffMime(new Uint8Array(await file.slice(0, 16).arrayBuffer()), file.name);
    if (!mime || !mimes.includes(mime))
      return notify.error(`نوع فایل مجاز نیست؛ فقط ${fileTypesLabel(mimes)}`);
    const body = new FormData();
    for (const [k, v] of Object.entries(fields ?? {})) body.set(k, v);
    body.set("file", file);
    setBusy(true);
    try {
      const res = await api<{ file: UploadDto }>(uploadUrl, { method: "POST", body });
      setLocalUrl(image ? URL.createObjectURL(file) : null);
      onChange(res.file);
    } catch (e) {
      notify.error(e);
    } finally {
      setBusy(false);
    }
  }

  const href = value && !localUrl ? savedHref : null;
  const preview = image && value ? (localUrl ?? href) : null;

  return (
    // Empty: the whole zone is the picker button. With a file: its own buttons take over.
    <div
      role={value ? undefined : "button"}
      tabIndex={value ? undefined : 0}
      aria-busy={busy}
      onClick={value ? undefined : pick}
      onKeyDown={(e) => {
        if (!value && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          pick();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer.files[0];
        if (file && !busy) void upload(file);
      }}
      data-invalid={a11y["aria-invalid"] || undefined}
      className={cn(
        "flex min-h-28 items-center gap-4 rounded-xl border-2 border-dashed border-border bg-surface-muted/40 p-4 transition-colors",
        "hover:border-primary/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring",
        "data-[invalid=true]:border-danger",
        !value && "cursor-pointer",
        dragging && "border-primary bg-primary/5",
      )}
    >
      <input
        ref={input}
        id={id}
        type="file"
        tabIndex={-1}
        className="sr-only"
        accept={acceptAttr(mimes)}
        {...a11y}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void upload(file);
        }}
      />
      <span
        className={cn(
          "flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl ring-1 [&_svg]:size-7",
          tones[tone],
        )}
      >
        {busy ? (
          <SpinnerIcon className="animate-spin" />
        ) : preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob / authenticated API URL
          <img src={preview} alt="" className="size-full object-cover" />
        ) : value ? (
          <FileIcon />
        ) : (
          icon
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
        {value ? (
          <>
            <span className="max-w-full truncate text-sm font-bold" dir="auto" title={value.name}>
              {value.name}
            </span>
            <span className="text-xs text-muted-foreground">{formatFileSize(value.size)}</span>
            <span className="flex flex-wrap gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                icon={<UploadIcon />}
                aria-label={`تغییر فایل ${value.name}`}
                onClick={pick}
              >
                تغییر
              </Button>
              {href && (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex h-control-sm items-center gap-1 rounded-lg border border-border px-2.5 text-xs hover:bg-surface-muted [&_svg]:size-3.5"
                >
                  <DownloadIcon />
                  مشاهده
                </a>
              )}
              <Button
                type="button"
                size="sm"
                variant="ghost"
                icon={<CloseIcon />}
                aria-label={`حذف فایل ${value.name}`}
                onClick={() => {
                  setLocalUrl(null);
                  onChange(null);
                }}
              >
                حذف
              </Button>
            </span>
          </>
        ) : (
          <>
            <span className="text-sm font-bold">{title}</span>
            <span className="text-xs text-muted-foreground">
              فرمت‌های مجاز: {fileTypesLabel(mimes)} — حداکثر {formatFileSize(maxBytes)}
            </span>
            <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", tones[tone])}>
              {busy ? "در حال بارگذاری…" : "کلیک برای انتخاب از دستگاه"}
            </span>
          </>
        )}
      </span>
    </div>
  );
}
