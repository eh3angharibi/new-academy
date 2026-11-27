import { z, zId, zOptionalText } from "@/lib/zod";
import { OTHER_ACTION_TYPES, PLAN_ACTION_VALUES, PLAN_ACTIONS, type PlanActionType, type PlanStatus } from "./kinds";
import type { GapNeed, SkipCounts } from "./rules";

/** POST /api/admin/development-plan-items — turn one engine recommendation into an IDP item. */
export const createPlanItemSchema = z.object({
  personId: zId(),
  candidateId: zId(),
  competencyId: zId(),
  courseId: zId(),
  note: zOptionalText(1000),
});
export type CreatePlanItemValues = z.output<typeof createPlanItemSchema>;

const otherActions = OTHER_ACTION_TYPES.map((a) => a.value) as string[];

/** POST …/<id>/status — approve / reject / cancel / convert / complete. */
export const planStatusSchema = z
  .object({
    action: z.enum(PLAN_ACTIONS),
    note: zOptionalText(1000),
    actionType: z.enum(PLAN_ACTION_VALUES).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.action === "reject" && !v.note)
      ctx.addIssue({ code: "custom", path: ["note"], message: "دلیل رد را بنویسید" });
    if (v.action === "convert" && !(v.actionType && otherActions.includes(v.actionType)))
      ctx.addIssue({ code: "custom", path: ["actionType"], message: "نوع اقدام توسعه‌ای را انتخاب کنید" });
  });
export type PlanStatusValues = z.output<typeof planStatusSchema>;

/** POST …/<id>/enroll — enroll the person in one run of the recommended course. */
export const planEnrollSchema = z.object({ runId: zId() });
export type PlanEnrollValues = z.output<typeof planEnrollSchema>;

export type PlanItemDto = {
  id: string;
  competencyId: string;
  competency: string;
  courseId: string | null;
  course: string | null;
  actionType: PlanActionType;
  actionLabel: string;
  status: PlanStatus;
  statusLabel: string;
  statusTone: "primary" | "success" | "warning" | "danger" | "info" | "neutral";
  candidateId: string;
  /** Title of the centre whose finalized result is the basis. */
  center: string;
  /** True when the basis is the person's current latest finalized result. */
  currentBasis: boolean;
  /** Snapshot numbers — only for readers with assessment access (D-916). */
  basis: {
    gap: number;
    expectedScore: number;
    consensusScore: number;
    targetScore: number | null;
    weight: number;
    minGap: number;
    rank: number;
  } | null;
  reason: string;
  enrollment: { id: string; runId: string; run: string; statusLabel: string } | null;
  note: string | null;
  decisionNote: string | null;
  /** ISO timestamps. */
  createdAt: string;
  decidedAt: string | null;
  doneAt: string | null;
  createdBy: string | null;
  decidedBy: string | null;
};

/** One row of «گپ‌های نیازمند توسعه»: a (competency, course) recommendation or a gap without one. */
export type NeedRow = {
  key: string;
  competencyId: string;
  competency: string;
  /** Null without assessment access. */
  gap: number | null;
  currentLevel: string | null;
  status: GapNeed["status"];
  course: { id: string; title: string; targetLevel: string | null; minGap: number } | null;
  reason: string;
  /** IDP item already made for this recommendation (this basis, or an open one from an earlier). */
  item: { id: string; statusLabel: string; statusTone: PlanItemDto["statusTone"] } | null;
  /** Courses left out because passed / enrolled (status «taken»). */
  taken: string[];
  skipped: SkipCounts;
};

export type DevelopmentNeedsDto = {
  basis: { candidateId: string; center: string; target: string; finalizedAt: string } | null;
  withScores: boolean;
  canManage: boolean;
  rows: NeedRow[];
  items: PlanItemDto[];
  /** Open runs of each recommended course: `courseId → runs`. */
  runs: Record<string, { value: string; label: string }[]>;
};
