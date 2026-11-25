import { z, zBool, zOptionalDate, zOptionalId, zOptionalMobile, zOptionalText, zText } from "@/lib/zod";
import { COMPETENCY_CATEGORY_VALUES, type CompetencyCategory } from "@/modules/competencies/categories";

const toArray = (v: unknown) => (v === "" || v == null ? [] : Array.isArray(v) ? v : [v]);

export const assessorSchema = z.object({
  firstName: zText(60),
  lastName: zText(80),
  mobile: zOptionalMobile(),
  isExternal: zBool().default(false),
  organization: zOptionalText(150),
  expertise: z.preprocess(toArray, z.array(z.enum(COMPETENCY_CATEGORY_VALUES)).default([])),
  psychApprovedAt: zOptionalDate(),
  userId: zOptionalId(),
  personId: zOptionalId(),
  notes: zOptionalText(2000),
  isActive: zBool().default(true),
});

export type AssessorInput = z.input<typeof assessorSchema>;
export type AssessorValues = z.output<typeof assessorSchema>;

export type AssessorDto = {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  mobile: string | null;
  isExternal: boolean;
  organization: string | null;
  expertise: CompetencyCategory[];
  expertiseLabels: string[];
  /** «YYYY-MM-DD». */
  psychApprovedAt: string | null;
  /** Rates psychological competencies but lacks the working group's approval. */
  psychPending: boolean;
  user: { id: string; fullName: string; mobile: string } | null;
  person: { id: string; fullName: string } | null;
  notes: string | null;
  /** Centres served on and candidates assigned (computed). */
  stats: { centers: number; candidates: number };
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};
