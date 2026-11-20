import { z, zBool, zOptionalId, zSortOrder, zText } from "@/lib/zod";
import { PERSON_VOCABULARY_KEYS, type PersonVocabularyKey } from "./kinds";

export const personVocabularySchema = z.object({
  kind: z.enum(PERSON_VOCABULARY_KEYS),
  name: zText(150),
  /** Required for hierarchical kinds (county → province), ignored for the rest (service). */
  parentId: zOptionalId(),
  sortOrder: zSortOrder(),
  isActive: zBool().default(true),
});

/** The kind of an existing item never changes; it is ignored on update. */
export const personVocabularyUpdateSchema = personVocabularySchema.omit({ kind: true });

export type PersonVocabularyInput = z.input<typeof personVocabularySchema>;

export type PersonVocabularyDto = {
  id: string;
  kind: PersonVocabularyKey;
  name: string;
  parentId: string | null;
  parentName: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

/** Option shape for pick-lists in later modules (profiles, dynamic fields). */
export type PersonVocabularyOption = {
  value: string;
  label: string;
  isActive: boolean;
  /** Parent item (county → province) so dependent selects can filter on the client. */
  parentId: string | null;
};
