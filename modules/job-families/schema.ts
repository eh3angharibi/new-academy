import { z, zBool, zOptionalText, zSortOrder, zText } from "@/lib/zod";

export const jobFamilySchema = z.object({
  name: zText(150),
  description: zOptionalText(2000),
  sortOrder: zSortOrder(),
  isActive: zBool().default(true),
});

export type JobFamilyInput = z.input<typeof jobFamilySchema>;
export type JobFamilyValues = z.output<typeof jobFamilySchema>;

export type JobFamilyDto = {
  id: string;
  name: string;
  description: string | null;
  titleCount: number;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};
