import {
  z,
  zBool,
  zIdArray,
  zOptionalDate,
  zOptionalId,
  zOptionalText,
  zOptionalUrl,
  zText,
} from "@/lib/zod";
import type { UploadDto } from "@/lib/file-types";
import { CONTENT_ACTION_VALUES, CONTENT_KIND_VALUES, type ContentKind, type ContentStatus } from "./kinds";

const toArray = (v: unknown) => (v === "" || v == null ? [] : Array.isArray(v) ? v : [v]);

/** Tags typed as «الف، ب، ج» or an array → trimmed, distinct, at most 20. */
const zTags = () =>
  z.preprocess(
    (v) =>
      (typeof v === "string" ? v.split(/[،,]/) : toArray(v)).map((t) => String(t).trim()).filter(Boolean),
    z.array(z.string().max(40)).max(20),
  );

export const contentSchema = z.object({
  title: zText(300),
  kind: z.enum(CONTENT_KIND_VALUES),
  summary: zOptionalText(2000),
  category: zOptionalText(100),
  tags: zTags().default([]),
  author: zOptionalText(200),
  publisher: zOptionalText(200),
  publishedOn: zOptionalDate(),
  issueNo: zOptionalText(60),
  coverId: zOptionalId(),
  fileId: zOptionalId(),
  externalUrl: zOptionalUrl(),
  audienceAll: zBool().default(false),
  unitIds: zIdArray(),
  familyIds: zIdArray(),
  levels: z.preprocess(
    (v) => toArray(v).map((x) => Number(x)),
    z.array(z.number().int().min(1).max(4)).default([]),
  ),
  personIds: zIdArray(),
  coreIds: zIdArray(),
});
export type ContentInput = z.input<typeof contentSchema>;
export type ContentValues = z.output<typeof contentSchema>;

export const statusActionSchema = z.object({ action: z.enum(CONTENT_ACTION_VALUES) });

export type AudienceDto = {
  all: boolean;
  units: { id: string; label: string }[];
  families: { id: string; label: string }[];
  levels: { id: number; label: string }[];
  people: { id: string; label: string }[];
  cores: { id: string; label: string }[];
};

/** A content as the admin sees it. */
export type ContentDto = {
  id: string;
  title: string;
  kind: ContentKind;
  kindLabel: string;
  summary: string | null;
  category: string | null;
  tags: string[];
  author: string | null;
  publisher: string | null;
  /** «YYYY-MM-DD». */
  publishedOn: string | null;
  issueNo: string | null;
  cover: UploadDto | null;
  file: UploadDto | null;
  externalUrl: string | null;
  status: ContentStatus;
  statusLabel: string;
  audience: AudienceDto;
  /** «همه»، «۲ هلدینگ/شرکت · ۱ گروه شغلی»، … */
  audienceSummary: string;
  publishedAt: string | null;
  archivedAt: string | null;
  stats: { views: number; downloads: number };
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
};

/** A content as a personal-panel user sees it — nothing about other audiences. */
export type MyContentDto = {
  id: string;
  title: string;
  kind: ContentKind;
  kindLabel: string;
  summary: string | null;
  category: string | null;
  tags: string[];
  author: string | null;
  publisher: string | null;
  publishedOn: string | null;
  issueNo: string | null;
  hasCover: boolean;
  file: { mimeType: string; size: number } | null;
  externalUrl: string | null;
};
