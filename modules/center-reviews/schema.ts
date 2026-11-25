import {
  z,
  zBool,
  zDate,
  zId,
  zInt,
  zOptionalId,
  zOptionalNumber,
  zOptionalText,
  zSortOrder,
  zText,
} from "@/lib/zod";
import { RESPONDENT_VALUES, type Respondent } from "@/modules/assessment-centers/kinds";

const toArray = (v: unknown) => (v === "" || v == null ? [] : Array.isArray(v) ? v : [v]);

export const criterionSchema = z.object({
  title: zText(200),
  description: zOptionalText(1000),
  maxScore: zInt(1, 100).default(10),
  respondents: z.preprocess(toArray, z.array(z.enum(RESPONDENT_VALUES)).default([])),
  sortOrder: zSortOrder(),
  isActive: zBool().default(true),
});
export type CriterionInput = z.input<typeof criterionSchema>;
export type CriterionValues = z.output<typeof criterionSchema>;

export type CriterionDto = {
  id: string;
  title: string;
  description: string | null;
  maxScore: number;
  /** Empty = every respondent type. */
  respondents: Respondent[];
  respondentLabels: string[];
  answers: number;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export const reviewSchema = z
  .object({
    centerId: zId(),
    respondentType: z.enum(RESPONDENT_VALUES, { error: "پاسخ‌دهنده را انتخاب کنید" }),
    assessorId: zOptionalId(),
    candidateId: zOptionalId(),
    respondentName: zOptionalText(150),
    reviewedAt: zDate(),
    comment: zOptionalText(4000),
    /** One row per criterion shown on the form; empty score = not answered. */
    scores: z
      .array(
        z.object({
          criterionId: zId(),
          score: zOptionalNumber(0, 100).refine(
            (v) => v === null || Number.isInteger(v),
            "عدد باید صحیح باشد",
          ),
        }),
      )
      .max(100),
    toolIssues: z
      .array(z.object({ toolId: zOptionalId(), description: zText(1000) }))
      .max(30)
      .default([]),
  })
  .superRefine((v, ctx) => {
    if (v.respondentType === "assessor" && !v.assessorId) {
      ctx.addIssue({ code: "custom", path: ["assessorId"], message: "ارزیاب را انتخاب کنید" });
    }
    if (v.respondentType === "candidate" && !v.candidateId) {
      ctx.addIssue({ code: "custom", path: ["candidateId"], message: "شرکت‌کننده را انتخاب کنید" });
    }
    if (v.respondentType === "observer" && !v.respondentName?.trim()) {
      ctx.addIssue({ code: "custom", path: ["respondentName"], message: "نام ناظر را بنویسید" });
    }
  });
export type ReviewInput = z.input<typeof reviewSchema>;
export type ReviewValues = z.output<typeof reviewSchema>;

export type ReviewDto = {
  id: string;
  centerId: string;
  respondentType: Respondent;
  respondentTypeLabel: string;
  /** Who filled it: observer name, assessor or candidate full name. */
  respondent: string;
  assessorId: string | null;
  candidateId: string | null;
  respondentName: string | null;
  /** «YYYY-MM-DD». */
  reviewedAt: string;
  comment: string | null;
  scores: { criterionId: string; title: string; score: number; maxScore: number }[];
  total: number;
  max: number;
  percent: number | null;
  satisfactory: boolean | null;
  toolIssues: { toolId: string | null; toolName: string | null; description: string }[];
  createdAt: string;
  updatedAt: string;
};

/** Per-criterion average of a centre, as a percentage of the criterion maximum. */
export type CriterionAverage = { criterionId: string; title: string; answers: number; percent: number };
