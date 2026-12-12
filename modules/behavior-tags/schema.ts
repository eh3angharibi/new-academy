import { searchKey } from "@/lib/normalize";
import { z, zBool, zId, zText } from "@/lib/zod";
import { TAG_SOURCES } from "./access";

export const TAGS_HREF = "/admin/tags";
export const TAGS_API = "/api/admin/behavior-tags";
export const personTagsApi = (personId: string) => `/api/admin/people/${personId}/behavior-tags`;
export const DEFAULT_TAG_COLOR = "#0f766e";
export const TAG_COLOR_PATTERN = /^#[0-9a-f]{6}$/i;

export const behaviorTagSchema = z.object({
  name: zText(100).refine((name) => searchKey(name).length > 0, "نام برچسب را وارد کنید"),
  color: z
    .string()
    .trim()
    .regex(TAG_COLOR_PATTERN, "رنگ را به‌شکل #0f766e وارد کنید")
    .toLowerCase()
    .optional(),
  category: z.string().trim().max(80).nullable().optional(),
  isActive: zBool().default(true),
});

export const recordTagsSchema = z.object({
  source: z.enum(TAG_SOURCES),
  tagIds: z.array(zId()).min(1).max(100),
});

export type BehaviorTagValues = z.output<typeof behaviorTagSchema>;
export type BehaviorTagDto = {
  id: string;
  name: string;
  color: string;
  category: string | null;
  isActive: boolean;
};
