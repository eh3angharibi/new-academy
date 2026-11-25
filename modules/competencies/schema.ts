import { z, zBool, zOptionalId, zOptionalText, zSortOrder, zText } from "@/lib/zod";
import type { RatingScaleLevelDto } from "@/modules/rating-scales/schema";
import {
  COMPETENCY_CATEGORY_VALUES,
  SCORING_MODE_VALUES,
  type CompetencyCategory,
  type ScoringMode,
} from "./categories";

export const competencySchema = z.object({
  name: zText(150),
  code: zOptionalText(30),
  category: z.enum(COMPETENCY_CATEGORY_VALUES, { error: "دسته‌ی شایستگی را انتخاب کنید" }),
  scoring: z.enum(SCORING_MODE_VALUES, { error: "نحوه‌ی سنجش را انتخاب کنید" }),
  scaleId: zOptionalId(),
  description: zOptionalText(4000),
  /** Behavioural indicators, in display order. */
  indicators: z
    .array(z.object({ text: zText(500) }))
    .max(30, "حداکثر ۳۰ شاخص")
    .default([]),
  sortOrder: zSortOrder(),
  isActive: zBool().default(true),
});

export type CompetencyInput = z.input<typeof competencySchema>;
export type CompetencyValues = z.output<typeof competencySchema>;

export type CompetencyDto = {
  id: string;
  name: string;
  code: string | null;
  category: CompetencyCategory;
  categoryLabel: string;
  scoring: ScoringMode;
  scoringLabel: string;
  /** The competency's own scale, or null = the default scale. */
  scaleId: string | null;
  /** Name and levels of the scale in effect (own or default); null when no default scale exists. */
  scale: { id: string; name: string; isDefault: boolean; levels: RatingScaleLevelDto[] } | null;
  description: string | null;
  indicators: string[];
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};
