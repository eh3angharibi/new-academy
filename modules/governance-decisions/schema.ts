import { z, zDate, zOptionalId, zOptionalText, zText } from "@/lib/zod";
import { DECISION_BODY_VALUES, type DecisionBody } from "./kinds";

export const decisionSchema = z
  .object({
    body: z.enum(DECISION_BODY_VALUES),
    familyId: zOptionalId(),
    number: zText(60),
    decidedAt: zDate(),
    subject: zText(300),
    description: zOptionalText(4000),
  })
  .superRefine((v, ctx) => {
    if (v.body === "committee" && !v.familyId) {
      ctx.addIssue({ code: "custom", path: ["familyId"], message: "کمیته‌ی عالی کدام گروه شغلی؟" });
    }
  });
export type DecisionInput = z.input<typeof decisionSchema>;
export type DecisionValues = z.output<typeof decisionSchema>;

export type DecisionDto = {
  id: string;
  body: DecisionBody;
  bodyLabel: string;
  family: { id: string; name: string } | null;
  /** «کمیته‌ی عالی فنی‌ـ‌تخصصی — مالی» etc. */
  authority: string;
  number: string;
  /** «YYYY-MM-DD». */
  decidedAt: string;
  subject: string;
  description: string | null;
  /** Records that cite the decision (computed). */
  uses: { certificates: number; certificateEvents: number };
  createdAt: string;
  updatedAt: string;
};
