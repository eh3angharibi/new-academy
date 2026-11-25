import { z, zId, zIdArray, zInt, zOptionalDate, zOptionalText, zText } from "@/lib/zod";
import { CENTER_STATUS_VALUES, TEAM_ROLE_VALUES, type CenterStatus, type TeamRole } from "./kinds";

const toArray = (v: unknown) => (v === "" || v == null ? [] : Array.isArray(v) ? v : [v]);

export const centerSchema = z
  .object({
    code: zText(30),
    title: zText(200),
    entryPathId: zId(),
    executor: zOptionalText(150),
    venue: zOptionalText(200),
    startDate: zOptionalDate(),
    endDate: zOptionalDate(),
    status: z.enum(CENTER_STATUS_VALUES).default("planned"),
    cancelReason: zOptionalText(1000),
    centerWeight: zInt(0, 100).default(60),
    psychologyWeight: zInt(0, 100).default(40),
    description: zOptionalText(4000),
  })
  .superRefine((v, ctx) => {
    if (v.startDate && v.endDate && v.endDate < v.startDate) {
      ctx.addIssue({ code: "custom", path: ["endDate"], message: "تاریخ پایان نمی‌تواند پیش از شروع باشد" });
    }
    if (v.centerWeight + v.psychologyWeight !== 100) {
      ctx.addIssue({ code: "custom", path: ["psychologyWeight"], message: "جمع دو وزن باید ۱۰۰ باشد" });
    }
    if (v.status === "cancelled" && !v.cancelReason?.trim()) {
      ctx.addIssue({ code: "custom", path: ["cancelReason"], message: "دلیل لغو را بنویسید" });
    }
  });
export type CenterInput = z.input<typeof centerSchema>;
export type CenterValues = z.output<typeof centerSchema>;

/** PUT …/<id>/team — the whole team, in display order. */
export const teamSchema = z
  .object({
    members: z
      .array(z.object({ assessorId: zId(), role: z.enum(TEAM_ROLE_VALUES).default("assessor") }))
      .max(100),
  })
  .superRefine((v, ctx) => {
    const seen = new Set<string>();
    v.members.forEach((m, i) => {
      if (seen.has(m.assessorId)) {
        ctx.addIssue({
          code: "custom",
          path: ["members", i, "assessorId"],
          message: "این ارزیاب تکراری است",
        });
      }
      seen.add(m.assessorId);
    });
  });
export type TeamInput = z.input<typeof teamSchema>;
export type TeamValues = z.output<typeof teamSchema>;

/** PUT …/<id>/exercises — every exercise of the centre with its competencies. */
export const exercisesSchema = z
  .object({
    exercises: z
      .array(
        z.object({
          toolId: zId(),
          sessionDate: zOptionalDate(),
          competencyIds: z.preprocess(toArray, zIdArray()),
          note: zOptionalText(500),
        }),
      )
      .max(50),
  })
  .superRefine((v, ctx) => {
    const seen = new Set<string>();
    v.exercises.forEach((e, i) => {
      if (seen.has(e.toolId)) {
        ctx.addIssue({ code: "custom", path: ["exercises", i, "toolId"], message: "این ابزار تکراری است" });
      }
      seen.add(e.toolId);
    });
  });
export type ExercisesInput = z.input<typeof exercisesSchema>;
export type ExercisesValues = z.output<typeof exercisesSchema>;

export type CenterTeamMember = {
  assessorId: string;
  fullName: string;
  organization: string | null;
  isExternal: boolean;
  role: TeamRole;
  roleLabel: string;
};

export type CenterExercise = {
  id: string;
  toolId: string;
  toolName: string;
  methodLabel: string;
  /** «YYYY-MM-DD». */
  sessionDate: string | null;
  note: string | null;
  competencies: { id: string; name: string }[];
};

/** Quality of the centre from its reviews (computed, D-809). */
export type CenterQuality = {
  reviews: number;
  /** Average of each review's score as a percentage of its maximum; null without reviews. */
  percent: number | null;
  satisfactory: boolean | null;
};

export type CenterDto = {
  id: string;
  code: string;
  title: string;
  entryPath: { id: string; name: string };
  executor: string | null;
  venue: string | null;
  startDate: string | null;
  endDate: string | null;
  status: CenterStatus;
  statusLabel: string;
  cancelReason: string | null;
  centerWeight: number;
  psychologyWeight: number;
  description: string | null;
  team: CenterTeamMember[];
  exercises: CenterExercise[];
  /** Candidates per status key, and in total. */
  candidates: { total: number; byStatus: Record<string, number> };
  quality: CenterQuality;
  createdAt: string;
  updatedAt: string;
};
