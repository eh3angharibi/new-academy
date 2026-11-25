import type { UploadDto } from "@/lib/file-types";
import type { PersonVocabularyOption } from "@/modules/person-vocabulary/schema";
import {
  z,
  zBool,
  zOptionalId,
  zOptionalMobile,
  zOptionalNationalId,
  zOptionalNumber,
  zOptionalText,
  zText,
} from "@/lib/zod";
import {
  EMPLOYMENT_STATUS_VALUES,
  PERSON_VOCABULARY_FIELDS,
  type EmploymentStatus,
  type PersonVocabularyField,
} from "./constants";

type VocabularyIdKey = `${PersonVocabularyField}Id`;
type VocabularyNameKey = `${PersonVocabularyField}Name`;

const vocabularyIds = Object.fromEntries(
  PERSON_VOCABULARY_FIELDS.map((f) => [`${f.field}Id`, zOptionalId()]),
) as Record<VocabularyIdKey, ReturnType<typeof zOptionalId>>;

/** Create and edit share one shape. Vocabulary/file ids are checked by the service. */
export const personSchema = z.object({
  firstName: zText(100),
  lastName: zText(100),
  nationalId: zOptionalNationalId(),
  mobile: zOptionalMobile(),
  age: zOptionalNumber(10, 100).pipe(z.number().int("سن باید عدد صحیح باشد").nullable()),
  tenureNote: zOptionalText(2000),
  ...vocabularyIds,
  employmentStatus: z.enum(EMPLOYMENT_STATUS_VALUES).default("employed"),
  photoId: zOptionalId(),
  resumeId: zOptionalId(),
  isActive: zBool().default(true),
});

export type PersonInput = z.input<typeof personSchema>;
export type PersonValues = z.output<typeof personSchema>;

export type PersonDto = {
  id: string;
  /** Stable record number («ردیف»): 1 = first registered profile. */
  rowNo: number;
  firstName: string;
  lastName: string;
  fullName: string;
  nationalId: string | null;
  mobile: string | null;
  age: number | null;
  tenureNote: string | null;
  employmentStatus: EmploymentStatus;
  employmentStatusLabel: string;
  photo: UploadDto | null;
  resume: UploadDto | null;
  /** Job title of the current primary assignment (D-802). */
  currentPosition: string | null;
  /** Entry path of that assignment. */
  entryPath: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
} & Record<VocabularyIdKey | VocabularyNameKey, string | null>;

/** Pick-list options of every vocabulary field (county options carry their province). */
export type PersonFormOptions = Record<PersonVocabularyField, PersonVocabularyOption[]>;
