import {
  z,
  zBool,
  zId,
  zInt,
  zOptionalDate,
  zOptionalId,
  zOptionalNumber,
  zOptionalText,
  zText,
} from "@/lib/zod";
import type { CompetencyCategory, ScoringMode } from "@/modules/competencies/categories";
import type { ModelStatus } from "./rules";

/** Empty select/array values arrive as "" or a single string from forms. */
const toArray = (v: unknown) => (v === "" || v == null ? [] : Array.isArray(v) ? v : [v]);

const itemSchema = z.object({
  competencyId: zId(),
  /** Required for scored competencies (service); ignored for gate / descriptive ones. */
  expectedScore: zOptionalNumber(0, 100).refine(
    (v) => v === null || Number.isInteger(v),
    "عدد باید صحیح باشد",
  ),
  weight: zInt(1, 10).default(1),
  isRequired: zBool().default(true),
});

export const competencyModelSchema = z
  .object({
    name: zText(150),
    familyId: zOptionalId(),
    levels: z.preprocess(
      (v) => toArray(v).map((x) => Number(x)),
      z.array(z.number().int().min(1).max(4)).default([]),
    ),
    entryPathId: zOptionalId(),
    description: zOptionalText(2000),
    items: z.array(itemSchema).min(1, "حداقل یک شایستگی اضافه کنید").max(150),
  })
  .superRefine((v, ctx) => {
    const seen = new Set<string>();
    v.items.forEach((it, i) => {
      if (seen.has(it.competencyId)) {
        ctx.addIssue({
          code: "custom",
          path: ["items", i, "competencyId"],
          message: "این شایستگی دوبار آمده است",
        });
      }
      seen.add(it.competencyId);
    });
  });

export type CompetencyModelInput = z.input<typeof competencyModelSchema>;
export type CompetencyModelValues = z.output<typeof competencyModelSchema>;

/** POST …/<id>/status — approve a draft, archive an approved model, or start a new draft version. */
export const modelStatusActionSchema = z.object({
  action: z.enum(["approve", "archive", "new_version"]),
  approvedAt: zOptionalDate(),
  approvalRef: zOptionalText(300),
});
export type ModelStatusAction = z.output<typeof modelStatusActionSchema>;

export type CompetencyModelItemDto = {
  competencyId: string;
  name: string;
  code: string | null;
  category: CompetencyCategory;
  categoryLabel: string;
  scoring: ScoringMode;
  scoringLabel: string;
  expectedScore: number | null;
  /** Level of the expected score on the competency's scale (e.g. «پیشرفته»). */
  expectedLevel: string | null;
  weight: number;
  isRequired: boolean;
  /** False when the competency was deactivated after it was added. */
  isActive: boolean;
};

export type CompetencyModelDto = {
  id: string;
  lineageId: string;
  version: number;
  name: string;
  family: { id: string; name: string } | null;
  levels: number[];
  levelLabels: string[];
  entryPath: { id: string; name: string } | null;
  status: ModelStatus;
  statusLabel: string;
  /** «YYYY-MM-DD». */
  approvedAt: string | null;
  approvalRef: string | null;
  description: string | null;
  items: CompetencyModelItemDto[];
  /** Every version of the same model, newest first. */
  versions: { id: string; version: number; status: ModelStatus }[];
  createdAt: string;
  updatedAt: string;
};

/** A competency offered in the model form, with what the form needs to hint the level. */
export type CompetencyPick = {
  value: string;
  label: string;
  category: CompetencyCategory;
  scoring: ScoringMode;
  levels: { title: string; minScore: number }[];
};

/** One cell of the coverage matrix: the model applying to a family × level, if any. */
export type CoverageCell = {
  level: number;
  model: { id: string; name: string; version: number; items: number } | null;
};
export type CoverageRow = { familyId: string; familyName: string; cells: CoverageCell[] };
