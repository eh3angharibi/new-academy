import { z, zId, zOptionalId, zOptionalNumber, zOptionalText } from "@/lib/zod";
import { RECOMMENDATION_VALUES, type Recommendation } from "@/modules/assessment-centers/kinds";
import type { CompetencyCategory, ScoringMode } from "@/modules/competencies/categories";

/** «pass» / «fail» / "" from selects → true / false / null. */
const zPass = () =>
  z.preprocess(
    (v) => (v === "pass" || v === true ? true : v === "fail" || v === false ? false : null),
    z.boolean().nullable(),
  );
const zScore = () =>
  zOptionalNumber(0, 100).refine((v) => v === null || Number.isInteger(v), "عدد باید صحیح باشد");

/** PUT a rating sheet: every cell of the sheet; empty cells are cleared. */
export const ratingSheetSchema = z.object({
  /** Admin entry on behalf of an assessor; ignored in the assessor panel (from the session). */
  assessorId: zOptionalId(),
  ratings: z
    .array(
      z.object({
        exerciseId: zId(),
        competencyId: zId(),
        score: zScore(),
        passed: zPass(),
        evidence: zOptionalText(2000),
      }),
    )
    .max(1000),
});
export type RatingSheetInput = z.input<typeof ratingSheetSchema>;
export type RatingSheetValues = z.output<typeof ratingSheetSchema>;

export type SheetCompetency = {
  id: string;
  name: string;
  category: CompetencyCategory;
  categoryLabel: string;
  scoring: ScoringMode;
  indicators: string[];
  levels: { title: string; minScore: number }[];
};

export type RatingSheet = {
  candidate: {
    id: string;
    fullName: string;
    target: string;
    center: { id: string; code: string; title: string };
    model: string | null;
  };
  assessor: { id: string; fullName: string };
  /** False when the centre is not running / in integration or the result is finalized. */
  editable: boolean;
  lockedReason: string | null;
  exercises: {
    id: string;
    toolName: string;
    methodLabel: string;
    sessionDate: string | null;
    competencies: SheetCompetency[];
  }[];
  ratings: {
    exerciseId: string;
    competencyId: string;
    score: number | null;
    passed: boolean | null;
    evidence: string | null;
  }[];
};

/** A candidate on an assessor's dashboard, with how much of the sheet is filled. */
export type MyCandidate = {
  candidateId: string;
  fullName: string;
  target: string;
  center: { id: string; code: string; title: string; statusLabel: string };
  editable: boolean;
  cells: number;
  filled: number;
  finalized: boolean;
};

/** PUT the integration session (D-811); `finalize` locks the result. */
export const integrationSchema = z.object({
  items: z
    .array(
      z.object({
        competencyId: zId(),
        consensusScore: zScore(),
        passed: zPass(),
        note: zOptionalText(1000),
      }),
    )
    .max(200),
  developabilityScore: zOptionalNumber(0, 100).refine(
    (v) => v === null || Number.isInteger(v),
    "عدد باید صحیح باشد",
  ),
  recommendation: z.preprocess((v) => (v === "" ? null : v), z.enum(RECOMMENDATION_VALUES).nullable()),
  growthCenterOpinion: zOptionalText(4000),
  centerExpertOpinion: zOptionalText(4000),
  strengths: zOptionalText(4000),
  developmentAreas: zOptionalText(4000),
  finalize: z.boolean().default(false),
});
export type IntegrationInput = z.input<typeof integrationSchema>;
export type IntegrationValues = z.output<typeof integrationSchema>;

export type IntegrationItem = SheetCompetency & {
  weight: number;
  isRequired: boolean;
  expectedScore: number | null;
  ratings: {
    assessor: string;
    exercise: string;
    score: number | null;
    passed: boolean | null;
    evidence: string | null;
  }[];
  raw: { average: number | null; passVotes: number; failVotes: number };
  consensusScore: number | null;
  passed: boolean | null;
  note: string | null;
};

export type IntegrationView = {
  candidate: RatingSheet["candidate"] & { statusLabel: string };
  weights: { centerWeight: number; psychologyWeight: number };
  items: IntegrationItem[];
  /** Assessors assigned without conflict and how many cells each has filled. */
  assessors: { id: string; fullName: string; filled: number; cells: number }[];
  result: {
    centerScore: number | null;
    psychologyScore: number | null;
    finalScore: number | null;
    gatePassed: boolean | null;
    developabilityScore: number | null;
    recommendation: Recommendation | null;
    growthCenterOpinion: string | null;
    centerExpertOpinion: string | null;
    strengths: string | null;
    developmentAreas: string | null;
    finalizedAt: string | null;
    finalizedBy: string | null;
  };
};

/** PUT …/<candidate>/detailed-report — attach (or remove with null) the detailed report (D-818). */
export const detailedReportSchema = z.object({ fileId: zOptionalId() });
export type DetailedReportValues = z.output<typeof detailedReportSchema>;
