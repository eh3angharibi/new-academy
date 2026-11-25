import { z, zBool, zIdArray, zOptionalNumber, zOptionalText, zSortOrder, zText } from "@/lib/zod";
import {
  TOOL_DIFFICULTY_VALUES,
  TOOL_FORMAT_VALUES,
  TOOL_METHOD_VALUES,
  type ToolDifficulty,
  type ToolFormat,
  type ToolMethod,
} from "@/modules/assessment-centers/kinds";

const toArray = (v: unknown) => (v === "" || v == null ? [] : Array.isArray(v) ? v : [v]);

export const assessmentToolSchema = z.object({
  name: zText(150),
  method: z.enum(TOOL_METHOD_VALUES, { error: "روش را انتخاب کنید" }),
  format: z.enum(TOOL_FORMAT_VALUES).default("individual"),
  difficulty: z.enum(TOOL_DIFFICULTY_VALUES).default("simple"),
  durationMinutes: zOptionalNumber(1, 1440).refine(
    (v) => v === null || Number.isInteger(v),
    "عدد باید صحیح باشد",
  ),
  description: zOptionalText(4000),
  competencyIds: z.preprocess(toArray, zIdArray()),
  sortOrder: zSortOrder(),
  isActive: zBool().default(true),
});

export type AssessmentToolInput = z.input<typeof assessmentToolSchema>;
export type AssessmentToolValues = z.output<typeof assessmentToolSchema>;

export type AssessmentToolDto = {
  id: string;
  name: string;
  method: ToolMethod;
  methodLabel: string;
  format: ToolFormat;
  formatLabel: string;
  difficulty: ToolDifficulty;
  difficultyLabel: string;
  durationMinutes: number | null;
  description: string | null;
  competencies: { id: string; name: string }[];
  /** Centres that used the tool and tool issues reported in quality reviews (computed). */
  stats: { centers: number; issues: number };
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};
