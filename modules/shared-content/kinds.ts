/**
 * Paths and fixed scales of shared content (D-1901..D-1905). Client-safe; DB CHECKs accept only these.
 */
import { IMAGE_MIMES, type FileMime } from "@/lib/file-types";

export const CONTENT_HREF = "/admin/content-sharing";
export const CONTENT_API = "/api/admin/shared-content";
export const CONTENT_TITLE = "محتوا و انتشارات";
export const MY_CONTENT_HREF = "/viewer/content";
export const MY_CONTENT_API = "/api/viewer/content";

/** The main file is a PDF (D-1904); the cover an image. */
export const CONTENT_FILE_MIMES = ["application/pdf"] as const satisfies FileMime[];
export const CONTENT_COVER_MIMES = IMAGE_MIMES;

type Tone = "primary" | "success" | "warning" | "danger" | "info" | "neutral";
type Option = { value: string; label: string; tone: Tone };
const valuesOf = <T extends readonly Option[]>(list: T) =>
  list.map((o) => o.value) as unknown as [T[number]["value"], ...T[number]["value"][]];
const finder =
  <T extends readonly Option[]>(list: T) =>
  (v: string): T[number] =>
    list.find((o) => o.value === v) ?? list[0]!;

export const CONTENT_KINDS = [
  { value: "magazine", label: "مجله", tone: "primary" },
  { value: "journal", label: "نشریه", tone: "primary" },
  { value: "booklet", label: "کتابچه", tone: "info" },
  { value: "article", label: "مقاله", tone: "info" },
  { value: "report", label: "گزارش", tone: "neutral" },
  { value: "guide", label: "راهنما", tone: "success" },
  { value: "other", label: "سایر", tone: "neutral" },
] as const;
export type ContentKind = (typeof CONTENT_KINDS)[number]["value"];
export const CONTENT_KIND_VALUES = valuesOf(CONTENT_KINDS);
export const contentKindOf = finder(CONTENT_KINDS);

/** Each status has its own label and icon in the UI, not only a colour. */
export const CONTENT_STATUSES = [
  { value: "draft", label: "پیش‌نویس", tone: "warning" },
  { value: "published", label: "منتشرشده", tone: "success" },
  { value: "archived", label: "بایگانی‌شده", tone: "neutral" },
] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number]["value"];
export const contentStatusOf = finder(CONTENT_STATUSES);

/** Status changes and the statuses each starts from. */
export const CONTENT_ACTIONS = {
  publish: { label: "انتشار", from: ["draft"], to: "published" },
  unpublish: { label: "خارج‌کردن از انتشار", from: ["published"], to: "draft" },
  archive: { label: "بایگانی", from: ["draft", "published"], to: "archived" },
  restore: { label: "بازگردانی به پیش‌نویس", from: ["archived"], to: "draft" },
} as const satisfies Record<string, { label: string; from: readonly ContentStatus[]; to: ContentStatus }>;
export type ContentAction = keyof typeof CONTENT_ACTIONS;
export const CONTENT_ACTION_VALUES = Object.keys(CONTENT_ACTIONS) as [ContentAction, ...ContentAction[]];

export const CONTENT_SORTS = [
  { value: "newest", label: "جدیدترین" },
  { value: "title", label: "عنوان" },
] as const;
export type ContentSort = (typeof CONTENT_SORTS)[number]["value"];

export const PAGE_SIZE = 12;
