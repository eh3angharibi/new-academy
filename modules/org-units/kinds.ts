/**
 * Kinds of organisation units and where each may sit in the tree. Client-safe.
 * `parents` lists allowed parent kinds; `null` means it may be a root.
 * `fields` lists the extra attributes the kind carries (shown in the form and details).
 */
export const ORG_UNIT_KINDS = [
  {
    key: "holding",
    label: "هلدینگ / گروه",
    parents: [null, "holding"],
    fields: ["industry", "domain", "operatingModel"],
  },
  {
    key: "company",
    label: "شرکت / سازمان",
    parents: [null, "holding", "company"],
    fields: ["industry", "province"],
  },
  { key: "division", label: "معاونت / بخش", parents: ["holding", "company"], fields: [] },
  { key: "department", label: "اداره / دپارتمان", parents: ["holding", "company", "division"], fields: [] },
  {
    key: "unit",
    label: "واحد / گروه کاری",
    parents: ["company", "division", "department", "unit"],
    fields: [],
  },
] as const satisfies readonly {
  key: string;
  label: string;
  parents: readonly (string | null)[];
  fields: readonly OrgUnitField[];
}[];

export type OrgUnitField = "industry" | "domain" | "operatingModel" | "province";
export type OrgUnitKind = (typeof ORG_UNIT_KINDS)[number]["key"];

export const ORG_UNIT_KIND_KEYS = ORG_UNIT_KINDS.map((k) => k.key) as [OrgUnitKind, ...OrgUnitKind[]];

export const orgUnitKindLabel = (kind: string) => ORG_UNIT_KINDS.find((k) => k.key === kind)?.label ?? kind;

/** Whether a unit of `kind` may sit under a parent of `parentKind` (`null` = root). */
export function canNest(kind: string, parentKind: string | null): boolean {
  const def = ORG_UNIT_KINDS.find((k) => k.key === kind);
  return !!def && (def.parents as readonly (string | null)[]).includes(parentKind);
}

/** Kinds that may be created under a parent of `parentKind` (`null` = root). */
export const childKinds = (parentKind: string | null) =>
  ORG_UNIT_KINDS.filter((k) => canNest(k.key, parentKind));

/** The usual child of a parent: root → holding, holding → company, company → division, … */
const NATURAL_CHILD: Record<string, OrgUnitKind> = {
  root: "holding",
  holding: "company",
  company: "division",
  division: "department",
  department: "unit",
  unit: "unit",
};
export const defaultChildKind = (parentKind: string | null): OrgUnitKind =>
  NATURAL_CHILD[parentKind ?? "root"] ?? "company";

export const kindHasField = (kind: string, field: OrgUnitField) =>
  (ORG_UNIT_KINDS.find((k) => k.key === kind)?.fields as readonly string[] | undefined)?.includes(field) ??
  false;

/** «حوزه‌ی فعالیت» of a holding. */
export const ORG_DOMAINS = [
  { value: "national", label: "کشوری" },
  { value: "international", label: "بین‌المللی" },
] as const;

/** «نوع» (operating model) of a holding. */
export const ORG_OPERATING_MODELS = [
  { value: "centralized", label: "متمرکز" },
  { value: "decentralized", label: "غیرمتمرکز" },
] as const;

export const ORG_DOMAIN_VALUES = ORG_DOMAINS.map((d) => d.value) as [string, ...string[]];
export const ORG_OPERATING_MODEL_VALUES = ORG_OPERATING_MODELS.map((d) => d.value) as [string, ...string[]];

export const orgDomainLabel = (v: string | null) => ORG_DOMAINS.find((d) => d.value === v)?.label ?? null;
export const orgOperatingModelLabel = (v: string | null) =>
  ORG_OPERATING_MODELS.find((d) => d.value === v)?.label ?? null;
