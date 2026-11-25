import { z, zId, zInt, zNumber, zOptionalDate, zOptionalNumber, zOptionalText, zText } from "@/lib/zod";
import type { LearningType } from "@/modules/learning-courses/kinds";
import {
  ORIGIN_VALUES,
  PLAN_STATUS_VALUES,
  PRIORITY_VALUES,
  type Origin,
  type PlanStatus,
  type Priority,
} from "./kinds";

const target = {
  targetHoursPerPerson: zNumber(0, 2000),
  targetParticipationPercent: zInt(0, 100),
};

export const planSchema = z
  .object({
    year: zInt(1390, 1500),
    title: zText(200),
    status: z.enum(PLAN_STATUS_VALUES).default("draft"),
    approvedAt: zOptionalDate(),
    approvalRef: zOptionalText(300),
    ...target,
    budget: zOptionalNumber(0, 9e15),
    description: zOptionalText(4000),
    targets: z
      .array(z.object({ orgUnitId: zId(), ...target }))
      .max(200)
      .default([]),
  })
  .superRefine((v, ctx) => {
    const seen = new Set<string>();
    v.targets.forEach((t, i) => {
      if (seen.has(t.orgUnitId)) {
        ctx.addIssue({
          code: "custom",
          path: ["targets", i, "orgUnitId"],
          message: "این هلدینگ دوبار آمده است",
        });
      }
      seen.add(t.orgUnitId);
    });
  });
export type PlanInput = z.input<typeof planSchema>;
export type PlanValues = z.output<typeof planSchema>;

export const planItemSchema = z.object({
  planId: zId(),
  courseId: zId(),
  quarter: z.preprocess(
    (v) => (v === "" || v == null ? null : Number(v)),
    z.number().int().min(1).max(4).nullable(),
  ),
  plannedRuns: zInt(1, 500).default(1),
  plannedParticipants: zInt(0, 100_000),
  plannedBudget: zOptionalNumber(0, 9e15),
  priority: z.enum(PRIORITY_VALUES).default("normal"),
  origin: z.enum(ORIGIN_VALUES).default("other"),
  note: zOptionalText(1000),
});
export type PlanItemInput = z.input<typeof planItemSchema>;
export type PlanItemValues = z.output<typeof planItemSchema>;

/** Plan vs actual of one planned course. */
export type ItemActual = {
  runs: number;
  finishedRuns: number;
  /** Active (not withdrawn / absent) participants of its runs. */
  participants: number;
  passed: number;
  hours: number;
  cost: number;
};

export type PlanItemDto = {
  id: string;
  planId: string;
  course: { id: string; title: string; code: string | null; learningType: LearningType; hours: number };
  quarter: number | null;
  quarterLabel: string;
  plannedRuns: number;
  plannedParticipants: number;
  plannedBudget: number | null;
  priority: Priority;
  priorityLabel: string;
  origin: Origin;
  originLabel: string;
  note: string | null;
  actual: ItemActual;
  runs: { id: string; title: string; statusLabel: string; startDate: string | null }[];
};

export type PlanDto = {
  id: string;
  year: number;
  title: string;
  status: PlanStatus;
  statusLabel: string;
  approvedAt: string | null;
  approvalRef: string | null;
  targetHoursPerPerson: number;
  targetParticipationPercent: number;
  budget: number | null;
  description: string | null;
  targets: {
    orgUnitId: string;
    name: string;
    targetHoursPerPerson: number;
    targetParticipationPercent: number;
  }[];
  totals: { items: number; plannedRuns: number; plannedParticipants: number; plannedBudget: number };
  createdAt: string;
  updatedAt: string;
};
