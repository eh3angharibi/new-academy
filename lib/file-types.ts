/**
 * Uploadable file types and content sniffing. Client-safe: the browser uses it for `accept`
 * and an early check, the server for the authoritative check (lib/uploads.ts). The declared
 * MIME type and extension of an upload are never trusted on their own — the magic bytes decide.
 */

export const FILE_TYPES = {
  "image/jpeg": { label: "JPEG", exts: ["jpg", "jpeg"] },
  "image/png": { label: "PNG", exts: ["png"] },
  "image/webp": { label: "WebP", exts: ["webp"] },
  "application/pdf": { label: "PDF", exts: ["pdf"] },
  "application/msword": { label: "Word (doc)", exts: ["doc"] },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": {
    label: "Word (docx)",
    exts: ["docx"],
  },
} as const;

export type FileMime = keyof typeof FILE_TYPES;

/** A stored upload as the browser sees it (returned by upload routes, kept by forms until save). */
export type UploadDto = { id: string; name: string; mimeType: string; size: number };

export const IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"] as const satisfies FileMime[];
export const DOCUMENT_MIMES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const satisfies FileMime[];

/** Value for `<input type="file" accept>`. */
export function acceptAttr(mimes: readonly FileMime[]): string {
  return mimes.flatMap((m) => [m, ...FILE_TYPES[m].exts.map((e) => `.${e}`)]).join(",");
}

/** «JPEG، PNG، WebP» for hints. */
export function fileTypesLabel(mimes: readonly FileMime[]): string {
  return mimes.map((m) => FILE_TYPES[m].label).join("، ");
}

export function fileExtension(name: string): string {
  const i = name.lastIndexOf(".");
  return i < 0 ? "" : name.slice(i + 1).toLowerCase();
}

const startsWith = (b: Uint8Array, sig: number[], offset = 0) =>
  b.length >= offset + sig.length && sig.every((v, i) => b[offset + i] === v);

const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));

/**
 * Detects the real type from the first bytes. Word formats are containers (OLE / ZIP) shared by
 * other formats, so for them the extension must agree as well.
 */
export function sniffMime(head: Uint8Array, fileName: string): FileMime | null {
  const ext = fileExtension(fileName);
  if (startsWith(head, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(head, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(head, ascii("RIFF")) && startsWith(head, ascii("WEBP"), 8)) return "image/webp";
  if (startsWith(head, ascii("%PDF-"))) return "application/pdf";
  if (startsWith(head, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]) && ext === "doc") {
    return "application/msword";
  }
  if (startsWith(head, [0x50, 0x4b, 0x03, 0x04]) && ext === "docx") {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  return null;
}

/** «۱٫۵ مگابایت» / «۳۲۰ کیلوبایت». */
export function formatFileSize(bytes: number): string {
  const nf = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 });
  if (bytes >= 1024 * 1024) return `${nf.format(bytes / (1024 * 1024))} مگابایت`;
  return `${nf.format(Math.max(1, Math.round(bytes / 1024)))} کیلوبایت`;
}
