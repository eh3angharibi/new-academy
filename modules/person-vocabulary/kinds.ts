/**
 * The ten person/employment vocabularies (SPEC 5.3). Single source of truth for their keys,
 * URL segments and Persian labels. Client-safe (no server imports).
 *
 * - `key` is stored in `person_vocabulary_items.kind` and referenced by other modules
 *   (e.g. DynamicFieldDefinition.personVocabularyKind). Never rename a key.
 * - `path` is the URL segment: /admin/person-vocabulary/<path>.
 */
export const PERSON_VOCABULARY_KINDS = [
  {
    key: "gender",
    path: "genders",
    label: "جنسیت",
    listTitle: "جنسیت‌ها",
    newTitle: "جنسیت جدید",
    description: "تعریف مقادیر جنسیت برای پروفایل و گزارش",
  },
  {
    key: "marital_status",
    path: "marital-statuses",
    label: "وضعیت تأهل",
    listTitle: "وضعیت‌های تأهل",
    newTitle: "وضعیت تأهل جدید",
    description: "تعریف وضعیت‌های تأهل",
  },
  {
    key: "contract_type",
    path: "contract-types",
    label: "نوع قرارداد",
    listTitle: "انواع قرارداد",
    newTitle: "نوع قرارداد جدید",
    description: "تعریف انواع قرارداد استخدامی",
  },
  {
    key: "education_level",
    path: "education-levels",
    label: "مقطع تحصیلی",
    listTitle: "مقادیر تحصیلات",
    newTitle: "مقطع تحصیلی جدید",
    description: "تعریف سطوح و مقاطع تحصیلی",
  },
  {
    key: "field_of_study",
    path: "fields-of-study",
    label: "رشته‌ی تحصیلی",
    listTitle: "رشته‌های تحصیلی",
    newTitle: "رشته‌ی تحصیلی جدید",
    description: "تعریف رشته‌های تحصیلی",
  },
  {
    key: "university",
    path: "universities",
    label: "دانشگاه",
    listTitle: "دانشگاه‌ها",
    newTitle: "دانشگاه جدید",
    description: "تعریف دانشگاه‌ها",
  },
  {
    key: "university_type",
    path: "university-types",
    label: "نوع دانشگاه",
    listTitle: "انواع دانشگاه",
    newTitle: "نوع دانشگاه جدید",
    description: "تعریف انواع دانشگاه (مثلاً دولتی، آزاد، …)",
  },
  {
    key: "recruitment_method",
    path: "recruitment-methods",
    label: "روش جذب",
    listTitle: "روش‌های جذب",
    newTitle: "روش جذب جدید",
    description: "تعریف روش‌های جذب و استخدام",
  },
  {
    key: "province",
    path: "provinces",
    label: "استان",
    listTitle: "استان‌ها",
    newTitle: "استان جدید",
    description: "تعریف استان‌های کشور",
  },
  {
    key: "county",
    path: "counties",
    label: "شهرستان",
    listTitle: "شهرستان‌ها",
    newTitle: "شهرستان جدید",
    description: "تعریف شهرستان‌ها؛ هر شهرستان زیرمجموعه‌ی یک استان است",
    /** Each county belongs to one province (parentId). */
    parentKey: "province",
  },
] as const;

export type PersonVocabularyKind = (typeof PERSON_VOCABULARY_KINDS)[number];
export type PersonVocabularyKey = PersonVocabularyKind["key"];

export const PERSON_VOCABULARY_KEYS = PERSON_VOCABULARY_KINDS.map((k) => k.key) as [
  PersonVocabularyKey,
  ...PersonVocabularyKey[],
];

export function vocabularyKindByKey(key: string): PersonVocabularyKind | undefined {
  return PERSON_VOCABULARY_KINDS.find((k) => k.key === key);
}

/** The parent kind of a hierarchical kind (county → province), if any. */
export function vocabularyParentKind(kind: PersonVocabularyKind): PersonVocabularyKind | undefined {
  return "parentKey" in kind ? vocabularyKindByKey(kind.parentKey) : undefined;
}

export function vocabularyKindByPath(path: string): PersonVocabularyKind | undefined {
  return PERSON_VOCABULARY_KINDS.find((k) => k.path === path);
}

export const vocabularyHref = (kind: PersonVocabularyKind, ...rest: string[]) =>
  ["/admin/person-vocabulary", kind.path, ...rest].join("/");
