import { z, zBool, zId, zInt, zOptionalId, zOptionalText, zSortOrder, zText } from "@/lib/zod";
import type { PathProgress } from "@/modules/learning-plans/rules";

const toArray = (v: unknown) => (v === "" || v == null ? [] : Array.isArray(v) ? v : [v]);

export const pathSchema = z
  .object({
    name: zText(150),
    familyId: zOptionalId(),
    levels: z.preprocess(
      (v) => toArray(v).map((x) => Number(x)),
      z.array(z.number().int().min(1).max(4)).default([]),
    ),
    description: zOptionalText(2000),
    steps: z
      .array(
        z.object({
          courseId: zId(),
          stage: zInt(1, 20),
          isRequired: zBool().default(true),
          note: zOptionalText(300),
        }),
      )
      .min(1, "دست‌کم یک دوره اضافه کنید")
      .max(60),
    sortOrder: zSortOrder(),
    isActive: zBool().default(true),
  })
  .superRefine((v, ctx) => {
    const seen = new Set<string>();
    v.steps.forEach((s, i) => {
      if (seen.has(s.courseId)) {
        ctx.addIssue({ code: "custom", path: ["steps", i, "courseId"], message: "این دوره دوبار آمده است" });
      }
      seen.add(s.courseId);
    });
  });
export type PathInput = z.input<typeof pathSchema>;
export type PathValues = z.output<typeof pathSchema>;

export type PathStepDto = {
  courseId: string;
  title: string;
  code: string | null;
  hours: number;
  stage: number;
  isRequired: boolean;
  note: string | null;
  courseActive: boolean;
};

export type PathDto = {
  id: string;
  name: string;
  family: { id: string; name: string } | null;
  levels: number[];
  levelLabels: string[];
  description: string | null;
  steps: PathStepDto[];
  /** Distinct stage numbers, ascending. */
  stages: number[];
  requiredHours: number;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

/** A person in a path's scope with their progress. */
export type PathPersonRow = {
  id: string;
  fullName: string;
  nationalId: string | null;
  jobTitle: string;
  levelLabel: string;
  holding: string | null;
  progress: PathProgress;
  /** Titles of the next courses. */
  next: string[];
};
