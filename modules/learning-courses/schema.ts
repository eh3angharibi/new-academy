import {
  z,
  zBool,
  zId,
  zIdArray,
  zInt,
  zNumber,
  zOptionalId,
  zOptionalNumber,
  zOptionalText,
  zSortOrder,
  zText,
  zUrl,
} from "@/lib/zod";
import type { UploadDto } from "@/lib/file-types";
import type { CompetencyCategory, ScoringMode } from "@/modules/competencies/categories";
import {
  CRITERION_SOURCE_VALUES,
  DEFAULT_MIN_GAP,
  DEFAULT_PASS_THRESHOLD,
  DELIVERY_MODE_VALUES,
  LEARNING_TYPE_VALUES,
  type CriterionSource,
  type DeliveryMode,
  type LearningType,
} from "./kinds";

/** Empty select/array values arrive as "" or a single string from forms. */
const toArray = (v: unknown) => (v === "" || v == null ? [] : Array.isArray(v) ? v : [v]);

const competencyRow = z.object({
  competencyId: zId(),
  /** Ignored for gate / descriptive competencies (service). */
  targetScore: zOptionalNumber(0, 100).refine((v) => v === null || Number.isInteger(v), "عدد باید صحیح باشد"),
  weight: zInt(1, 10).default(1),
});

const criterionRow = z.object({
  label: zText(150),
  weight: zInt(1, 100),
  source: z.enum(CRITERION_SOURCE_VALUES).default("manual"),
});

const linkRow = z.object({ title: zText(150), url: zUrl() });

export const learningCourseSchema = z
  .object({
    title: zText(200),
    code: zOptionalText(30),
    learningType: z.enum(LEARNING_TYPE_VALUES, { error: "نوع یادگیری را انتخاب کنید" }),
    delivery: z.enum(DELIVERY_MODE_VALUES, { error: "شیوه‌ی ارائه را انتخاب کنید" }),
    durationHours: zNumber(0.5, 2000),
    provider: zOptionalText(150),
    instructor: zOptionalText(150),
    description: zOptionalText(4000),
    syllabus: zOptionalText(8000),
    passThreshold: zInt(0, 100).default(DEFAULT_PASS_THRESHOLD),
    minGap: zInt(0, 100).default(DEFAULT_MIN_GAP),
    familyIds: z.preprocess(toArray, zIdArray()),
    levels: z.preprocess(
      (v) => toArray(v).map((x) => Number(x)),
      z.array(z.number().int().min(1).max(4)).default([]),
    ),
    syllabusFileId: zOptionalId(),
    spotPlayerCourseId: zOptionalText(100),
    competencies: z.array(competencyRow).max(60, "حداکثر ۶۰ شایستگی").default([]),
    criteria: z.array(criterionRow).min(1, "حداقل یک معیار ارزشیابی لازم است").max(12),
    links: z.array(linkRow).max(20).default([]),
    sortOrder: zSortOrder(),
    isActive: zBool().default(true),
  })
  .superRefine((v, ctx) => {
    const seen = new Set<string>();
    v.competencies.forEach((c, i) => {
      if (seen.has(c.competencyId)) {
        ctx.addIssue({
          code: "custom",
          path: ["competencies", i, "competencyId"],
          message: "این شایستگی دوبار آمده است",
        });
      }
      seen.add(c.competencyId);
    });
    const labels = new Set<string>();
    let attendance = 0;
    v.criteria.forEach((c, i) => {
      const key = c.label.replace(/\s+/g, " ");
      if (labels.has(key)) {
        ctx.addIssue({ code: "custom", path: ["criteria", i, "label"], message: "این معیار دوبار آمده است" });
      }
      labels.add(key);
      if (c.source === "attendance" && ++attendance > 1) {
        ctx.addIssue({
          code: "custom",
          path: ["criteria", i, "source"],
          message: "فقط یک معیار می‌تواند از حضور و غیاب پر شود",
        });
      }
    });
  });

export type LearningCourseInput = z.input<typeof learningCourseSchema>;
export type LearningCourseValues = z.output<typeof learningCourseSchema>;

export type CourseCompetencyDto = {
  competencyId: string;
  name: string;
  category: CompetencyCategory;
  categoryLabel: string;
  scoring: ScoringMode;
  targetScore: number | null;
  /** Level of the target score on the competency's scale (e.g. «پیشرفته»). */
  targetLevel: string | null;
  weight: number;
  isActive: boolean;
};

export type CourseCriterionDto = {
  label: string;
  weight: number;
  /** Whole-percent share of the weight in the total. */
  share: number;
  source: CriterionSource;
};

export type LearningCourseDto = {
  id: string;
  title: string;
  code: string | null;
  learningType: LearningType;
  learningTypeLabel: string;
  delivery: DeliveryMode;
  deliveryLabel: string;
  durationHours: number;
  provider: string | null;
  instructor: string | null;
  description: string | null;
  syllabus: string | null;
  passThreshold: number;
  /** Only gaps strictly above this get the course recommended (D-918). */
  minGap: number;
  families: { id: string; name: string }[];
  /** Empty = every level. */
  levels: number[];
  levelLabels: string[];
  syllabusFile: UploadDto | null;
  spotPlayerCourseId: string | null;
  competencies: CourseCompetencyDto[];
  criteria: CourseCriterionDto[];
  links: { title: string; url: string }[];
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

/** One cell of the learning-pattern coverage: competencies of the family × level model vs courses. */
export type CourseCoverageCell = {
  level: number;
  model: { id: string; name: string } | null;
  /** Scored competencies of the model. */
  total: number;
  /** Names of those without an active course for this family and level. */
  uncovered: string[];
  /** Active courses whose audience includes this family and level and that target a model competency. */
  courses: number;
};
export type CourseCoverageRow = { familyId: string; familyName: string; cells: CourseCoverageCell[] };
