/** Client-safe constants of the person-profile module. */
import { DOCUMENT_MIMES, IMAGE_MIMES } from "@/lib/file-types";
import type { PersonVocabularyKey } from "@/modules/person-vocabulary/kinds";

export const PEOPLE_HREF = "/admin/hr/people";
export const PEOPLE_API = "/api/admin/hr/people";

export const EMPLOYMENT_STATUSES = [
  { value: "employed", label: "شاغل" },
  { value: "unemployed", label: "بیکار" },
  { value: "on_leave", label: "مرخصی / غیبت موقت" },
  { value: "retired", label: "بازنشسته" },
  { value: "other", label: "سایر" },
] as const;

export type EmploymentStatus = (typeof EMPLOYMENT_STATUSES)[number]["value"];

export const EMPLOYMENT_STATUS_VALUES = EMPLOYMENT_STATUSES.map((s) => s.value) as [
  EmploymentStatus,
  ...EmploymentStatus[],
];

export const employmentStatusLabel = (v: string) =>
  EMPLOYMENT_STATUSES.find((s) => s.value === v)?.label ?? "نامشخص";

/**
 * Vocabulary-backed fields of a profile, in form order. `field` is the DTO/schema key
 * (`<field>Id` / `<field>Name`); `kind` the person-vocabulary kind it draws from.
 */
export const PERSON_VOCABULARY_FIELDS = [
  { field: "gender", kind: "gender", label: "جنسیت" },
  { field: "maritalStatus", kind: "marital_status", label: "وضعیت تأهل" },
  { field: "contractType", kind: "contract_type", label: "نوع قرارداد" },
  { field: "educationLevel", kind: "education_level", label: "تحصیلات" },
  { field: "fieldOfStudy", kind: "field_of_study", label: "رشته" },
  { field: "university", kind: "university", label: "دانشگاه" },
  { field: "universityType", kind: "university_type", label: "نوع دانشگاه" },
  { field: "recruitmentMethod", kind: "recruitment_method", label: "روش جذب" },
  { field: "province", kind: "province", label: "استان" },
  { field: "county", kind: "county", label: "شهرستان" },
] as const satisfies readonly { field: string; kind: PersonVocabularyKey; label: string }[];

export type PersonVocabularyField = (typeof PERSON_VOCABULARY_FIELDS)[number]["field"];

/** Photo and résumé: the only files a profile holds (uploaded via the HR upload route). */
export const PERSON_FILE_SLOTS = {
  photo: { label: "عکس پروفایل", mimes: IMAGE_MIMES },
  resume: { label: "رزومه", mimes: DOCUMENT_MIMES },
} as const;

export type PersonFileSlot = keyof typeof PERSON_FILE_SLOTS;

export const isPersonFileSlot = (v: string): v is PersonFileSlot => v in PERSON_FILE_SLOTS;

export const personFileHref = (personId: string, slot: PersonFileSlot) =>
  `${PEOPLE_API}/${personId}/files/${slot}`;
