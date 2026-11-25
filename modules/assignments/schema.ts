import { z, zBool, zDate, zId, zOptionalDate, zOptionalId, zOptionalText } from "@/lib/zod";
import type { AssignmentStatus } from "./constants";

export const assignmentSchema = z
  .object({
    personId: zId(),
    workPostId: zId(),
    entryPathId: zOptionalId(),
    isPrimary: zBool().default(true),
    effectiveFrom: zDate(),
    effectiveTo: zOptionalDate(),
    centerApproved: zBool().default(false),
    notes: zOptionalText(2000),
  })
  .refine((v) => !v.effectiveTo || v.effectiveTo >= v.effectiveFrom, {
    path: ["effectiveTo"],
    message: "تاریخ پایان نمی‌تواند پیش از تاریخ شروع باشد",
  });

export type AssignmentInput = z.input<typeof assignmentSchema>;
export type AssignmentValues = z.output<typeof assignmentSchema>;

export type AssignmentDto = {
  id: string;
  personId: string;
  personName: string;
  personNationalId: string | null;
  personRowNo: number;
  workPostId: string;
  /** «مدیر مالی — شرکت X / معاونت مالی». */
  postLabel: string;
  jobTitleName: string;
  familyName: string;
  level: number;
  levelLabel: string;
  managerial: boolean;
  orgUnitId: string;
  orgUnitPath: string[];
  isTarget: boolean;
  entryPathId: string | null;
  entryPathName: string | null;
  isPrimary: boolean;
  /** «YYYY-MM-DD». */
  effectiveFrom: string;
  effectiveTo: string | null;
  status: AssignmentStatus;
  centerApproved: boolean;
  /** Target post without the centre's approval yet. */
  needsApproval: boolean;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

/** A post as offered in the assignment form, with what the seat requires and how full it is. */
export type AssignablePost = {
  id: string;
  label: string;
  jobTitleName: string;
  familyId: string;
  familyName: string;
  level: number;
  levelLabel: string;
  managerial: boolean;
  isTarget: boolean;
  isActive: boolean;
  capacity: number;
  occupied: number;
  requirements: string | null;
  minExperienceYears: number | null;
  description: string | null;
};
