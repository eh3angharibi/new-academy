import { z, zBool, zId, zInt, zOptionalNumber, zOptionalText, zSortOrder, zText } from "@/lib/zod";

export const jobTitleSchema = z.object({
  name: zText(200),
  familyId: zId(),
  level: zInt(1, 4),
  description: zOptionalText(2000),
  requirements: zOptionalText(4000),
  minExperienceYears: zOptionalNumber(0, 60).pipe(z.number().int("عدد باید صحیح باشد").nullable()),
  sortOrder: zSortOrder(),
  isActive: zBool().default(true),
});

export type JobTitleInput = z.input<typeof jobTitleSchema>;
export type JobTitleValues = z.output<typeof jobTitleSchema>;

export type JobTitleDto = {
  id: string;
  name: string;
  familyId: string;
  familyName: string;
  level: number;
  levelLabel: string;
  managerial: boolean;
  description: string | null;
  requirements: string | null;
  minExperienceYears: number | null;
  /** Number of posts using this title and their total capacity. */
  postCount: number;
  seatCount: number;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};
