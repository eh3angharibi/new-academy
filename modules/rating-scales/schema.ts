import { z, zBool, zInt, zOptionalText, zText } from "@/lib/zod";

const levelSchema = z.object({
  title: zText(60),
  minScore: zInt(0, 100),
});

export const ratingScaleSchema = z
  .object({
    name: zText(100),
    description: zOptionalText(1000),
    levels: z.array(levelSchema).min(2, "حداقل دو سطح تعریف کنید").max(10, "حداکثر ده سطح"),
    isDefault: zBool().default(false),
    isActive: zBool().default(true),
  })
  .superRefine((v, ctx) => {
    // Bands are lower bounds: one must start at 0 and no two may share a bound (D-801).
    if (v.levels.length && !v.levels.some((l) => l.minScore === 0)) {
      ctx.addIssue({
        code: "custom",
        path: ["levels", 0, "minScore"],
        message: "کف پایین‌ترین سطح باید ۰ باشد",
      });
    }
    const seen = new Set<number>();
    v.levels.forEach((l, i) => {
      if (seen.has(l.minScore)) {
        ctx.addIssue({
          code: "custom",
          path: ["levels", i, "minScore"],
          message: "کف دو سطح نمی‌تواند یکسان باشد",
        });
      }
      seen.add(l.minScore);
    });
    if (v.isDefault && !v.isActive) {
      ctx.addIssue({ code: "custom", path: ["isActive"], message: "مقیاس پیش‌فرض باید فعال باشد" });
    }
  });

export type RatingScaleInput = z.input<typeof ratingScaleSchema>;
export type RatingScaleValues = z.output<typeof ratingScaleSchema>;

export type RatingScaleLevelDto = {
  id: string;
  title: string;
  sortOrder: number;
  minScore: number;
  maxScore: number;
};

export type RatingScaleDto = {
  id: string;
  name: string;
  description: string | null;
  /** Low → high. */
  levels: RatingScaleLevelDto[];
  /** Competencies that name this scale explicitly (the default scale also serves those with none). */
  competencyCount: number;
  isDefault: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};
