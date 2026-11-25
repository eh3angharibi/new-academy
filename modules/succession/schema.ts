import { z, zId, zOptionalDate, zOptionalId, zOptionalText } from "@/lib/zod";
import {
  CANDIDATE_STATUS_VALUES,
  NEED_REASON_VALUES,
  NEED_STATUS_VALUES,
  type NeedReason,
  type NeedStatus,
  type Placement,
  type SuccessionCandidateStatus,
} from "./kinds";
import type { Rank } from "./rules";

export const needSchema = z.object({
  workPostId: zId(),
  reason: z.enum(NEED_REASON_VALUES),
  neededBy: zOptionalDate(),
  requestingUnitId: zOptionalId(),
  status: z.enum(NEED_STATUS_VALUES).default("open"),
  decisionId: zOptionalId(),
  note: zOptionalText(4000),
});
export type NeedInput = z.input<typeof needSchema>;
export type NeedValues = z.output<typeof needSchema>;

export const addCandidateSchema = z.object({ personId: zId() });

export const candidateSchema = z
  .object({
    status: z.enum(CANDIDATE_STATUS_VALUES),
    introducedAt: zOptionalDate(),
    decidedAt: zOptionalDate(),
    assignmentId: zOptionalId(),
    note: zOptionalText(2000),
  })
  .superRefine((v, ctx) => {
    if (v.status !== "eligible" && v.status !== "withdrawn" && !v.introducedAt) {
      ctx.addIssue({ code: "custom", path: ["introducedAt"], message: "تاریخ معرفی را وارد کنید" });
    }
    if ((v.status === "selected" || v.status === "rejected") && !v.decidedAt) {
      ctx.addIssue({ code: "custom", path: ["decidedAt"], message: "تاریخ تصمیم را وارد کنید" });
    }
  });
export type CandidateInput = z.input<typeof candidateSchema>;
export type CandidateValues = z.output<typeof candidateSchema>;

export type NeedDto = {
  id: string;
  post: {
    id: string;
    title: string;
    unit: string;
    familyId: string;
    family: string;
    level: number;
    levelLabel: string;
    isTarget: boolean;
  };
  occupants: string[];
  reason: NeedReason;
  reasonLabel: string;
  /** «YYYY-MM-DD». */
  neededBy: string | null;
  requestingUnit: { id: string; name: string } | null;
  status: NeedStatus;
  statusLabel: string;
  decision: { id: string; label: string } | null;
  note: string | null;
  counts: { candidates: number; introduced: number; selected: number };
  createdAt: string;
};

export type MatchDto = {
  person: { id: string; fullName: string };
  certificate: {
    id: string;
    number: string | null;
    levelLabel: string;
    expiresAt: string | null;
    expiringSoon: boolean;
  };
  fit: "same" | "below";
  fitLabel: string;
  currentSeat: string | null;
  inTargetSeat: boolean;
  rank: Rank;
};

export type SuccessionCandidateDto = {
  id: string;
  needId: string;
  person: { id: string; fullName: string };
  certificate: { id: string; number: string | null; levelLabel: string } | null;
  source: "system" | "manual";
  rankScore: number | null;
  rankReasons: string | null;
  status: SuccessionCandidateStatus;
  statusLabel: string;
  introducedAt: string | null;
  decidedAt: string | null;
  assignment: { id: string; label: string } | null;
  note: string | null;
};

export type HolderRow = {
  certificateId: string;
  number: string | null;
  person: { id: string; fullName: string };
  family: string;
  levelLabel: string;
  expiresAt: string | null;
  seat: string | null;
  placement: Placement;
  placementLabel: string;
  /** Needs the person is shortlisted for and not yet decided. */
  openShortlists: number;
};
