import { z, zBool, zId, zInt, zOptionalText, zSortOrder } from "@/lib/zod";

export const workPostSchema = z.object({
  orgUnitId: zId(),
  jobTitleId: zId(),
  code: zOptionalText(50),
  capacity: zInt(1, 1000).default(1),
  isTarget: zBool().default(false),
  notes: zOptionalText(2000),
  sortOrder: zSortOrder(),
  isActive: zBool().default(true),
});

export type WorkPostInput = z.input<typeof workPostSchema>;
export type WorkPostValues = z.output<typeof workPostSchema>;

export type WorkPostDto = {
  id: string;
  orgUnitId: string;
  /** Unit path, root first, the unit itself last. */
  orgUnitPath: string[];
  orgUnitName: string;
  jobTitleId: string;
  jobTitleName: string;
  familyName: string;
  level: number;
  levelLabel: string;
  managerial: boolean;
  /** «مدیر مالی — شرکت X / معاونت مالی». */
  displayLabel: string;
  code: string | null;
  capacity: number;
  /** Names of the people sitting on it today (current assignments). */
  occupants: string[];
  isTarget: boolean;
  notes: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};
