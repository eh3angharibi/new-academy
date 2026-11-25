import { z, zBool, zId, zOptionalDate, zOptionalId, zOptionalText } from "@/lib/zod";
import {
  CANDIDATE_STATUS_VALUES,
  type CandidateStatus,
  type Recommendation,
} from "@/modules/assessment-centers/kinds";

export const candidateSchema = z
  .object({
    centerId: zId(),
    personId: zId(),
    targetJobTitleId: zId(),
    targetUnitId: zOptionalId(),
    nominatingUnitId: zOptionalId(),
    nominationLetterNo: zOptionalText(60),
    nominationLetterDate: zOptionalDate(),
    status: z.enum(CANDIDATE_STATUS_VALUES).default("nominated"),
    note: zOptionalText(2000),
    assessors: z
      .array(
        z.object({
          assessorId: zId(),
          hasConflict: zBool().default(false),
          conflictNote: zOptionalText(500),
        }),
      )
      .max(30)
      .default([]),
  })
  .superRefine((v, ctx) => {
    const seen = new Set<string>();
    v.assessors.forEach((a, i) => {
      if (seen.has(a.assessorId)) {
        ctx.addIssue({
          code: "custom",
          path: ["assessors", i, "assessorId"],
          message: "این ارزیاب تکراری است",
        });
      }
      seen.add(a.assessorId);
      if (a.hasConflict && !a.conflictNote?.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["assessors", i, "conflictNote"],
          message: "نوع آشنایی را بنویسید",
        });
      }
    });
  });

export type CandidateInput = z.input<typeof candidateSchema>;
export type CandidateValues = z.output<typeof candidateSchema>;

export type CandidateDto = {
  id: string;
  center: { id: string; code: string; title: string };
  person: { id: string; fullName: string; nationalId: string | null; mobile: string | null };
  targetJobTitle: { id: string; name: string; familyName: string; level: number; levelLabel: string };
  targetUnit: { id: string; name: string } | null;
  nominatingUnit: { id: string; name: string } | null;
  nominationLetterNo: string | null;
  /** «YYYY-MM-DD». */
  nominationLetterDate: string | null;
  /** Competency model resolved for the target (snapshot, D-808); null = none approved yet. */
  model: { id: string; name: string; version: number } | null;
  status: CandidateStatus;
  statusLabel: string;
  /** Integration result (D-811); scores are stored when the result is finalized. */
  result: {
    finalScore: number | null;
    recommendation: Recommendation | null;
    recommendationLabel: string | null;
    finalized: boolean;
  };
  note: string | null;
  assessors: { assessorId: string; fullName: string; hasConflict: boolean; conflictNote: string | null }[];
  createdAt: string;
  updatedAt: string;
};
