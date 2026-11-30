import "server-only";
import type { UploadArtifact } from "@/generated/prisma/client";
import type { CurrentUser } from "./auth/session";
import { db } from "./db";
import { env } from "./env";
import { badRequest } from "./errors";
import { fileTypesLabel, formatFileSize, sniffMime, type FileMime, type UploadDto } from "./file-types";
import { getStorage } from "./storage";

export const toUploadDto = (a: UploadArtifact): UploadDto => ({
  id: a.id,
  name: a.originalName,
  mimeType: a.mimeType,
  size: a.size,
});

export const maxUploadBytes = () => Math.floor(env().UPLOAD_MAX_MB * 1024 * 1024);

/** Keeps a readable, harmless original name (no path parts or control characters). */
function safeName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  const clean = base.replace(/[\u0000-\u001f\u007f"<>|:*?]/g, "").trim();
  return (clean || "file").slice(0, 200);
}

/**
 * Validates one multipart file (size, real type by magic bytes, allow-list), stores it under a
 * random key and records an UploadArtifact owned by `actor`. Field errors go to `field`.
 */
export async function saveUpload(
  actor: CurrentUser,
  entry: FormDataEntryValue | null,
  allowed: readonly FileMime[],
  field = "file",
): Promise<UploadDto> {
  if (!entry || typeof entry === "string") {
    throw badRequest("فایلی ارسال نشده است", { [field]: "فایلی انتخاب نشده است" });
  }
  const max = maxUploadBytes();
  if (entry.size === 0) throw badRequest("فایل خالی است", { [field]: "فایل خالی است" });
  if (entry.size > max) {
    const msg = `حجم فایل بیش از حد مجاز (${formatFileSize(max)}) است`;
    throw badRequest(msg, { [field]: msg });
  }
  const data = Buffer.from(await entry.arrayBuffer());
  const name = safeName(entry.name);
  const mime = sniffMime(data.subarray(0, 16), name);
  if (!mime || !allowed.includes(mime)) {
    const msg = `نوع فایل مجاز نیست؛ فقط ${fileTypesLabel(allowed)}`;
    throw badRequest(msg, { [field]: msg });
  }
  const key = await getStorage().put(data);
  try {
    const row = await db.uploadArtifact.create({
      data: { fileId: key, originalName: name, mimeType: mime, size: data.length, uploadedById: actor.id },
    });
    return toUploadDto(row);
  } catch (e) {
    await getStorage().remove(key);
    throw e;
  }
}

/**
 * Accepts an upload id for a record field only if it is the record's current file or a fresh
 * upload by the same user with an allowed type — so nobody can attach someone else's file.
 */
export async function assertAttachableUpload(
  actor: CurrentUser,
  id: string | null | undefined,
  allowed: readonly FileMime[],
  field: string,
  currentId?: string | null,
): Promise<void> {
  if (!id || id === currentId) return;
  const row = await db.uploadArtifact.findUnique({ where: { id } });
  if (!row || row.uploadedById !== actor.id || !allowed.includes(row.mimeType as FileMime)) {
    throw badRequest("فایل انتخاب‌شده معتبر نیست؛ دوباره بارگذاری کنید", {
      [field]: "فایل معتبر نیست؛ دوباره بارگذاری کنید",
    });
  }
}

/** Turns «گزارش سالانه: ۱۴۰۵» into a file name with the stored file's extension. */
export function downloadName(title: string, original: string): string {
  const ext = original.includes(".") ? original.slice(original.lastIndexOf(".")) : "";
  const base = title
    .replace(/[\u0000-\u001f\u007f"<>|:*?\\/]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 150);
  return `${base || "file"}${ext}`;
}

/**
 * Streams a stored artifact; documents download, images display inline. Never sniffed by the browser.
 * `fileName` replaces the stored original name in the download. An inline PDF drops the CSP `sandbox`
 * (it would stop the browser's PDF viewer); the viewer keeps PDF scripts isolated itself (D-1904).
 */
export async function uploadResponse(
  id: string,
  disposition: "inline" | "attachment",
  opts: { fileName?: string } = {},
): Promise<Response | null> {
  const row = await db.uploadArtifact.findUnique({ where: { id } });
  if (!row) return null;
  const data = await getStorage().get(row.fileId);
  if (!data) return null;
  const name = opts.fileName ?? row.originalName;
  const ascii = name.replace(/[^\x20-\x7e]/g, "_");
  const pdfViewer = disposition === "inline" && row.mimeType === "application/pdf";
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": row.mimeType,
      "Content-Length": String(data.length),
      "Content-Disposition": `${disposition}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": pdfViewer
        ? "default-src 'none'; object-src 'self'; frame-ancestors 'self'"
        : "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
      "Cache-Control": "private, no-store",
    },
  });
}

/** Removes artifacts (and stored bytes) that a record no longer points to. */
export async function dropUploads(ids: (string | null | undefined)[]) {
  const list = ids.filter((v): v is string => !!v);
  if (!list.length) return;
  const rows = await db.uploadArtifact.findMany({ where: { id: { in: list } } });
  await db.uploadArtifact.deleteMany({ where: { id: { in: list } } });
  await Promise.all(rows.map((r) => getStorage().remove(r.fileId)));
}
